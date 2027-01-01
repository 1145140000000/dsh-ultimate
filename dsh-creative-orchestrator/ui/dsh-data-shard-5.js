/* DSH Static Data Shard #5 (20270101-ae15) — 410 modules */
(function(){
  var fns = {};
  function reg(id, fn) { if (!fns[id]) fns[id] = []; fns[id].push(fn); }
  reg("retroDatamoshBloomPlanPanel", function(){
(function(){
var panel = document.getElementById('retroDatamoshBloomPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroDatamoshBloomPlan-card';
var l = document.createElement('div');
l.className = 'retroDatamoshBloomPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroDatamoshBloomPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroDatamoshBloomPlanPanel=function renderRetroDatamoshBloomPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroDatamoshBloomPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroDatamoshBloomPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroDatamoshBloomPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroDatamoshBloomPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroDatamoshBloomPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroPixelSortPlanPanel", function(){
(function(){
var panel = document.getElementById('retroPixelSortPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroPixelSortPlan-card';
var l = document.createElement('div');
l.className = 'retroPixelSortPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroPixelSortPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroPixelSortPlanPanel=function renderRetroPixelSortPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroPixelSortPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroPixelSortPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroPixelSortPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroPixelSortPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroPixelSortPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRgbShiftArtifactPlanPanel", function(){
(function(){
var panel = document.getElementById('retroRgbShiftArtifactPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRgbShiftArtifactPlan-card';
var l = document.createElement('div');
l.className = 'retroRgbShiftArtifactPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRgbShiftArtifactPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRgbShiftArtifactPlanPanel=function renderRetroRgbShiftArtifactPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRgbShiftArtifactPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRgbShiftArtifactPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRgbShiftArtifactPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRgbShiftArtifactPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRgbShiftArtifactPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroCrtStackPlanPanel", function(){
(function(){
var panel = document.getElementById('retroCrtStackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroCrtStackPlan-card';
var l = document.createElement('div');
l.className = 'retroCrtStackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroCrtStackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroCrtStackPlanPanel=function renderRetroCrtStackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroCrtStackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroCrtStackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroCrtStackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroCrtStackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroCrtStackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroChiptuneChannelPlanPanel", function(){
(function(){
var panel = document.getElementById('retroChiptuneChannelPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroChiptuneChannelPlan-card';
var l = document.createElement('div');
l.className = 'retroChiptuneChannelPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroChiptuneChannelPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroChiptuneChannelPlanPanel=function renderRetroChiptuneChannelPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroChiptuneChannelPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroChiptuneChannelPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroChiptuneChannelPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroChiptuneChannelPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroChiptuneChannelPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroArpNoiseDrumPlanPanel", function(){
(function(){
var panel = document.getElementById('retroArpNoiseDrumPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroArpNoiseDrumPlan-card';
var l = document.createElement('div');
l.className = 'retroArpNoiseDrumPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroArpNoiseDrumPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroArpNoiseDrumPlanPanel=function renderRetroArpNoiseDrumPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroArpNoiseDrumPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroArpNoiseDrumPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroArpNoiseDrumPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroArpNoiseDrumPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroArpNoiseDrumPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRetroUiNarrativePlanPanel", function(){
(function(){
var panel = document.getElementById('retroRetroUiNarrativePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRetroUiNarrativePlan-card';
var l = document.createElement('div');
l.className = 'retroRetroUiNarrativePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRetroUiNarrativePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRetroUiNarrativePlanPanel=function renderRetroRetroUiNarrativePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRetroUiNarrativePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRetroUiNarrativePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRetroUiNarrativePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRetroUiNarrativePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRetroUiNarrativePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroMotionVectorFieldPlanPanel", function(){
(function(){
var panel = document.getElementById('retroMotionVectorFieldPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroMotionVectorFieldPlan-card';
var l = document.createElement('div');
l.className = 'retroMotionVectorFieldPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroMotionVectorFieldPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroMotionVectorFieldPlanPanel=function renderRetroMotionVectorFieldPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroMotionVectorFieldPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroMotionVectorFieldPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroMotionVectorFieldPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroMotionVectorFieldPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroMotionVectorFieldPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroResetFrameCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('retroResetFrameCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroResetFrameCheckPlan-card';
var l = document.createElement('div');
l.className = 'retroResetFrameCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroResetFrameCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroResetFrameCheckPlanPanel=function renderRetroResetFrameCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroResetFrameCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroResetFrameCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroResetFrameCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroResetFrameCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroResetFrameCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroBloomRatioCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('retroBloomRatioCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroBloomRatioCheckPlan-card';
var l = document.createElement('div');
l.className = 'retroBloomRatioCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroBloomRatioCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroBloomRatioCheckPlanPanel=function renderRetroBloomRatioCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroBloomRatioCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroBloomRatioCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroBloomRatioCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroBloomRatioCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroBloomRatioCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroSortThresholdBandPlanPanel", function(){
(function(){
var panel = document.getElementById('retroSortThresholdBandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroSortThresholdBandPlan-card';
var l = document.createElement('div');
l.className = 'retroSortThresholdBandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroSortThresholdBandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroSortThresholdBandPlanPanel=function renderRetroSortThresholdBandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroSortThresholdBandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroSortThresholdBandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroSortThresholdBandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroSortThresholdBandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroSortThresholdBandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroScanlineDensityPlanPanel", function(){
(function(){
var panel = document.getElementById('retroScanlineDensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroScanlineDensityPlan-card';
var l = document.createElement('div');
l.className = 'retroScanlineDensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroScanlineDensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroScanlineDensityPlanPanel=function renderRetroScanlineDensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroScanlineDensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroScanlineDensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroScanlineDensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroScanlineDensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroScanlineDensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroPhosphorMaskPlanPanel", function(){
(function(){
var panel = document.getElementById('retroPhosphorMaskPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroPhosphorMaskPlan-card';
var l = document.createElement('div');
l.className = 'retroPhosphorMaskPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroPhosphorMaskPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroPhosphorMaskPlanPanel=function renderRetroPhosphorMaskPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroPhosphorMaskPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroPhosphorMaskPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroPhosphorMaskPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroPhosphorMaskPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroPhosphorMaskPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroCrtBloomGlowPlanPanel", function(){
(function(){
var panel = document.getElementById('retroCrtBloomGlowPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroCrtBloomGlowPlan-card';
var l = document.createElement('div');
l.className = 'retroCrtBloomGlowPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroCrtBloomGlowPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroCrtBloomGlowPlanPanel=function renderRetroCrtBloomGlowPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroCrtBloomGlowPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroCrtBloomGlowPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroCrtBloomGlowPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroCrtBloomGlowPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroCrtBloomGlowPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroBarrelCurvaturePlanPanel", function(){
(function(){
var panel = document.getElementById('retroBarrelCurvaturePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroBarrelCurvaturePlan-card';
var l = document.createElement('div');
l.className = 'retroBarrelCurvaturePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroBarrelCurvaturePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroBarrelCurvaturePlanPanel=function renderRetroBarrelCurvaturePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroBarrelCurvaturePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroBarrelCurvaturePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroBarrelCurvaturePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroBarrelCurvaturePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroBarrelCurvaturePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroChromaticAberrationRetroPlanPanel", function(){
(function(){
var panel = document.getElementById('retroChromaticAberrationRetroPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroChromaticAberrationRetroPlan-card';
var l = document.createElement('div');
l.className = 'retroChromaticAberrationRetroPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroChromaticAberrationRetroPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroChromaticAberrationRetroPlanPanel=function renderRetroChromaticAberrationRetroPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroChromaticAberrationRetroPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroChromaticAberrationRetroPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroChromaticAberrationRetroPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroChromaticAberrationRetroPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroChromaticAberrationRetroPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRollBarNoisePlanPanel", function(){
(function(){
var panel = document.getElementById('retroRollBarNoisePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRollBarNoisePlan-card';
var l = document.createElement('div');
l.className = 'retroRollBarNoisePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRollBarNoisePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRollBarNoisePlanPanel=function renderRetroRollBarNoisePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRollBarNoisePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRollBarNoisePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRollBarNoisePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRollBarNoisePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRollBarNoisePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroBlockArtifactLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('retroBlockArtifactLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroBlockArtifactLayerPlan-card';
var l = document.createElement('div');
l.className = 'retroBlockArtifactLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroBlockArtifactLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroBlockArtifactLayerPlanPanel=function renderRetroBlockArtifactLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroBlockArtifactLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroBlockArtifactLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroBlockArtifactLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroBlockArtifactLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroBlockArtifactLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroFrameBlendGhostPlanPanel", function(){
(function(){
var panel = document.getElementById('retroFrameBlendGhostPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroFrameBlendGhostPlan-card';
var l = document.createElement('div');
l.className = 'retroFrameBlendGhostPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroFrameBlendGhostPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroFrameBlendGhostPlanPanel=function renderRetroFrameBlendGhostPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroFrameBlendGhostPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroFrameBlendGhostPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroFrameBlendGhostPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroFrameBlendGhostPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroFrameBlendGhostPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroSliceDisplacePlanPanel", function(){
(function(){
var panel = document.getElementById('retroSliceDisplacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroSliceDisplacePlan-card';
var l = document.createElement('div');
l.className = 'retroSliceDisplacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroSliceDisplacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroSliceDisplacePlanPanel=function renderRetroSliceDisplacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroSliceDisplacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroSliceDisplacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroSliceDisplacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroSliceDisplacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroSliceDisplacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroHalftoneDitherRetroPlanPanel", function(){
(function(){
var panel = document.getElementById('retroHalftoneDitherRetroPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroHalftoneDitherRetroPlan-card';
var l = document.createElement('div');
l.className = 'retroHalftoneDitherRetroPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroHalftoneDitherRetroPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroHalftoneDitherRetroPlanPanel=function renderRetroHalftoneDitherRetroPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroHalftoneDitherRetroPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroHalftoneDitherRetroPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroHalftoneDitherRetroPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroHalftoneDitherRetroPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroHalftoneDitherRetroPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroGlitchAcceptancePlanPanel", function(){
(function(){
var panel = document.getElementById('retroGlitchAcceptancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroGlitchAcceptancePlan-card';
var l = document.createElement('div');
l.className = 'retroGlitchAcceptancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroGlitchAcceptancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroGlitchAcceptancePlanPanel=function renderRetroGlitchAcceptancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroGlitchAcceptancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroGlitchAcceptancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroGlitchAcceptancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroGlitchAcceptancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroGlitchAcceptancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroGlitchFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('retroGlitchFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroGlitchFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'retroGlitchFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroGlitchFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroGlitchFinalComparePlanPanel=function renderRetroGlitchFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroGlitchFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroGlitchFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroGlitchFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroGlitchFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroGlitchFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroCharConvergeMorphPlanPanel", function(){
(function(){
var panel = document.getElementById('retroCharConvergeMorphPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroCharConvergeMorphPlan-card';
var l = document.createElement('div');
l.className = 'retroCharConvergeMorphPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroCharConvergeMorphPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroCharConvergeMorphPlanPanel=function renderRetroCharConvergeMorphPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroCharConvergeMorphPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroCharConvergeMorphPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroCharConvergeMorphPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroCharConvergeMorphPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroCharConvergeMorphPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroSilhouetteSamplePlanPanel", function(){
(function(){
var panel = document.getElementById('retroSilhouetteSamplePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroSilhouetteSamplePlan-card';
var l = document.createElement('div');
l.className = 'retroSilhouetteSamplePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroSilhouetteSamplePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroSilhouetteSamplePlanPanel=function renderRetroSilhouetteSamplePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroSilhouetteSamplePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroSilhouetteSamplePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroSilhouetteSamplePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroSilhouetteSamplePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroSilhouetteSamplePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroAsciiDensityGradientPlanPanel", function(){
(function(){
var panel = document.getElementById('retroAsciiDensityGradientPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroAsciiDensityGradientPlan-card';
var l = document.createElement('div');
l.className = 'retroAsciiDensityGradientPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroAsciiDensityGradientPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroAsciiDensityGradientPlanPanel=function renderRetroAsciiDensityGradientPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroAsciiDensityGradientPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroAsciiDensityGradientPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroAsciiDensityGradientPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroAsciiDensityGradientPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroAsciiDensityGradientPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroAsciiHandCloseupPlanPanel", function(){
(function(){
var panel = document.getElementById('retroAsciiHandCloseupPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroAsciiHandCloseupPlan-card';
var l = document.createElement('div');
l.className = 'retroAsciiHandCloseupPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroAsciiHandCloseupPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroAsciiHandCloseupPlanPanel=function renderRetroAsciiHandCloseupPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroAsciiHandCloseupPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroAsciiHandCloseupPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroAsciiHandCloseupPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroAsciiHandCloseupPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroAsciiHandCloseupPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroIconCollageFigurePlanPanel", function(){
(function(){
var panel = document.getElementById('retroIconCollageFigurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroIconCollageFigurePlan-card';
var l = document.createElement('div');
l.className = 'retroIconCollageFigurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroIconCollageFigurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroIconCollageFigurePlanPanel=function renderRetroIconCollageFigurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroIconCollageFigurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroIconCollageFigurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroIconCollageFigurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroIconCollageFigurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroIconCollageFigurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroWindowCollageFigurePlanPanel", function(){
(function(){
var panel = document.getElementById('retroWindowCollageFigurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroWindowCollageFigurePlan-card';
var l = document.createElement('div');
l.className = 'retroWindowCollageFigurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroWindowCollageFigurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroWindowCollageFigurePlanPanel=function renderRetroWindowCollageFigurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroWindowCollageFigurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroWindowCollageFigurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroWindowCollageFigurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroWindowCollageFigurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroWindowCollageFigurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroCardCollageFigurePlanPanel", function(){
(function(){
var panel = document.getElementById('retroCardCollageFigurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroCardCollageFigurePlan-card';
var l = document.createElement('div');
l.className = 'retroCardCollageFigurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroCardCollageFigurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroCardCollageFigurePlanPanel=function renderRetroCardCollageFigurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroCardCollageFigurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroCardCollageFigurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroCardCollageFigurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroCardCollageFigurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroCardCollageFigurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroTaskbarScenePlanPanel", function(){
(function(){
var panel = document.getElementById('retroTaskbarScenePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroTaskbarScenePlan-card';
var l = document.createElement('div');
l.className = 'retroTaskbarScenePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroTaskbarScenePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroTaskbarScenePlanPanel=function renderRetroTaskbarScenePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroTaskbarScenePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroTaskbarScenePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroTaskbarScenePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroTaskbarScenePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroTaskbarScenePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroBsodTypographyPlanPanel", function(){
(function(){
var panel = document.getElementById('retroBsodTypographyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroBsodTypographyPlan-card';
var l = document.createElement('div');
l.className = 'retroBsodTypographyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroBsodTypographyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroBsodTypographyPlanPanel=function renderRetroBsodTypographyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroBsodTypographyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroBsodTypographyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroBsodTypographyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroBsodTypographyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroBsodTypographyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroCrashDialogScenePlanPanel", function(){
(function(){
var panel = document.getElementById('retroCrashDialogScenePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroCrashDialogScenePlan-card';
var l = document.createElement('div');
l.className = 'retroCrashDialogScenePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroCrashDialogScenePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroCrashDialogScenePlanPanel=function renderRetroCrashDialogScenePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroCrashDialogScenePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroCrashDialogScenePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroCrashDialogScenePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroCrashDialogScenePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroCrashDialogScenePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroModifierStackGagPlanPanel", function(){
(function(){
var panel = document.getElementById('retroModifierStackGagPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroModifierStackGagPlan-card';
var l = document.createElement('div');
l.className = 'retroModifierStackGagPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroModifierStackGagPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroModifierStackGagPlanPanel=function renderRetroModifierStackGagPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroModifierStackGagPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroModifierStackGagPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroModifierStackGagPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroModifierStackGagPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroModifierStackGagPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroBlockyRigRunPlanPanel", function(){
(function(){
var panel = document.getElementById('retroBlockyRigRunPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroBlockyRigRunPlan-card';
var l = document.createElement('div');
l.className = 'retroBlockyRigRunPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroBlockyRigRunPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroBlockyRigRunPlanPanel=function renderRetroBlockyRigRunPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroBlockyRigRunPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroBlockyRigRunPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroBlockyRigRunPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroBlockyRigRunPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroBlockyRigRunPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroWireframeDissolvePlanPanel", function(){
(function(){
var panel = document.getElementById('retroWireframeDissolvePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroWireframeDissolvePlan-card';
var l = document.createElement('div');
l.className = 'retroWireframeDissolvePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroWireframeDissolvePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroWireframeDissolvePlanPanel=function renderRetroWireframeDissolvePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroWireframeDissolvePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroWireframeDissolvePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroWireframeDissolvePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroWireframeDissolvePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroWireframeDissolvePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroDigitalMatrixRainPlanPanel", function(){
(function(){
var panel = document.getElementById('retroDigitalMatrixRainPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroDigitalMatrixRainPlan-card';
var l = document.createElement('div');
l.className = 'retroDigitalMatrixRainPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroDigitalMatrixRainPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroDigitalMatrixRainPlanPanel=function renderRetroDigitalMatrixRainPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroDigitalMatrixRainPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroDigitalMatrixRainPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroDigitalMatrixRainPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroDigitalMatrixRainPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroDigitalMatrixRainPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroPixelTextEndingPlanPanel", function(){
(function(){
var panel = document.getElementById('retroPixelTextEndingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroPixelTextEndingPlan-card';
var l = document.createElement('div');
l.className = 'retroPixelTextEndingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroPixelTextEndingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroPixelTextEndingPlanPanel=function renderRetroPixelTextEndingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroPixelTextEndingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroPixelTextEndingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroPixelTextEndingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroPixelTextEndingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroPixelTextEndingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroLoadingProgressScenePlanPanel", function(){
(function(){
var panel = document.getElementById('retroLoadingProgressScenePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroLoadingProgressScenePlan-card';
var l = document.createElement('div');
l.className = 'retroLoadingProgressScenePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroLoadingProgressScenePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroLoadingProgressScenePlanPanel=function renderRetroLoadingProgressScenePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroLoadingProgressScenePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroLoadingProgressScenePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroLoadingProgressScenePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroLoadingProgressScenePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroLoadingProgressScenePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroMenuSelfdrawPlanPanel", function(){
(function(){
var panel = document.getElementById('retroMenuSelfdrawPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroMenuSelfdrawPlan-card';
var l = document.createElement('div');
l.className = 'retroMenuSelfdrawPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroMenuSelfdrawPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroMenuSelfdrawPlanPanel=function renderRetroMenuSelfdrawPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroMenuSelfdrawPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroMenuSelfdrawPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroMenuSelfdrawPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroMenuSelfdrawPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroMenuSelfdrawPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroTrademarkZeroCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('retroTrademarkZeroCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroTrademarkZeroCheckPlan-card';
var l = document.createElement('div');
l.className = 'retroTrademarkZeroCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroTrademarkZeroCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroTrademarkZeroCheckPlanPanel=function renderRetroTrademarkZeroCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroTrademarkZeroCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroTrademarkZeroCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroTrademarkZeroCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroTrademarkZeroCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroTrademarkZeroCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroCollageTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('retroCollageTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroCollageTransitionPlan-card';
var l = document.createElement('div');
l.className = 'retroCollageTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroCollageTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroCollageTransitionPlanPanel=function renderRetroCollageTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroCollageTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroCollageTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroCollageTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroCollageTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroCollageTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroCollageCoherencePlanPanel", function(){
(function(){
var panel = document.getElementById('retroCollageCoherencePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroCollageCoherencePlan-card';
var l = document.createElement('div');
l.className = 'retroCollageCoherencePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroCollageCoherencePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroCollageCoherencePlanPanel=function renderRetroCollageCoherencePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroCollageCoherencePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroCollageCoherencePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroCollageCoherencePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroCollageCoherencePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroCollageCoherencePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroSilhouetteReadablePlanPanel", function(){
(function(){
var panel = document.getElementById('retroSilhouetteReadablePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroSilhouetteReadablePlan-card';
var l = document.createElement('div');
l.className = 'retroSilhouetteReadablePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroSilhouetteReadablePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroSilhouetteReadablePlanPanel=function renderRetroSilhouetteReadablePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroSilhouetteReadablePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroSilhouetteReadablePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroSilhouetteReadablePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroSilhouetteReadablePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroSilhouetteReadablePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRetroSceneAcceptancePlanPanel", function(){
(function(){
var panel = document.getElementById('retroRetroSceneAcceptancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRetroSceneAcceptancePlan-card';
var l = document.createElement('div');
l.className = 'retroRetroSceneAcceptancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRetroSceneAcceptancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRetroSceneAcceptancePlanPanel=function renderRetroRetroSceneAcceptancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRetroSceneAcceptancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRetroSceneAcceptancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRetroSceneAcceptancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRetroSceneAcceptancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRetroSceneAcceptancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRetroTemplatePlan2PlanPanel", function(){
(function(){
var panel = document.getElementById('retroRetroTemplatePlan2PlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRetroTemplatePlan2Plan-card';
var l = document.createElement('div');
l.className = 'retroRetroTemplatePlan2Plan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRetroTemplatePlan2Plan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRetroTemplatePlan2PlanPanel=function renderRetroRetroTemplatePlan2PlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRetroTemplatePlan2PlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRetroTemplatePlan2PlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRetroTemplatePlan2PlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRetroTemplatePlan2Plan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRetroTemplatePlan2Plan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRetroFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('retroRetroFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRetroFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'retroRetroFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRetroFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRetroFinalComparePlanPanel=function renderRetroRetroFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRetroFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRetroFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRetroFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRetroFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRetroFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroNesFiveChannelPlanPanel", function(){
(function(){
var panel = document.getElementById('retroNesFiveChannelPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroNesFiveChannelPlan-card';
var l = document.createElement('div');
l.className = 'retroNesFiveChannelPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroNesFiveChannelPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroNesFiveChannelPlanPanel=function renderRetroNesFiveChannelPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroNesFiveChannelPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroNesFiveChannelPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroNesFiveChannelPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroNesFiveChannelPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroNesFiveChannelPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroDutyCycleTimbrePlanPanel", function(){
(function(){
var panel = document.getElementById('retroDutyCycleTimbrePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroDutyCycleTimbrePlan-card';
var l = document.createElement('div');
l.className = 'retroDutyCycleTimbrePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroDutyCycleTimbrePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroDutyCycleTimbrePlanPanel=function renderRetroDutyCycleTimbrePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroDutyCycleTimbrePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroDutyCycleTimbrePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroDutyCycleTimbrePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroDutyCycleTimbrePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroDutyCycleTimbrePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroArpStepSpeedPlanPanel", function(){
(function(){
var panel = document.getElementById('retroArpStepSpeedPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroArpStepSpeedPlan-card';
var l = document.createElement('div');
l.className = 'retroArpStepSpeedPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroArpStepSpeedPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroArpStepSpeedPlanPanel=function renderRetroArpStepSpeedPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroArpStepSpeedPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroArpStepSpeedPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroArpStepSpeedPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroArpStepSpeedPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroArpStepSpeedPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroNoiseDrumDecayPlanPanel", function(){
(function(){
var panel = document.getElementById('retroNoiseDrumDecayPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroNoiseDrumDecayPlan-card';
var l = document.createElement('div');
l.className = 'retroNoiseDrumDecayPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroNoiseDrumDecayPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroNoiseDrumDecayPlanPanel=function renderRetroNoiseDrumDecayPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroNoiseDrumDecayPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroNoiseDrumDecayPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroNoiseDrumDecayPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroNoiseDrumDecayPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroNoiseDrumDecayPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroVibratoDelayPlanPanel", function(){
(function(){
var panel = document.getElementById('retroVibratoDelayPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroVibratoDelayPlan-card';
var l = document.createElement('div');
l.className = 'retroVibratoDelayPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroVibratoDelayPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroVibratoDelayPlanPanel=function renderRetroVibratoDelayPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroVibratoDelayPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroVibratoDelayPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroVibratoDelayPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroVibratoDelayPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroVibratoDelayPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroSquareMelodyPlanPanel", function(){
(function(){
var panel = document.getElementById('retroSquareMelodyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroSquareMelodyPlan-card';
var l = document.createElement('div');
l.className = 'retroSquareMelodyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroSquareMelodyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroSquareMelodyPlanPanel=function renderRetroSquareMelodyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroSquareMelodyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroSquareMelodyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroSquareMelodyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroSquareMelodyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroSquareMelodyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroTriangleBassPlanPanel", function(){
(function(){
var panel = document.getElementById('retroTriangleBassPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroTriangleBassPlan-card';
var l = document.createElement('div');
l.className = 'retroTriangleBassPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroTriangleBassPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroTriangleBassPlanPanel=function renderRetroTriangleBassPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroTriangleBassPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroTriangleBassPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroTriangleBassPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroTriangleBassPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroTriangleBassPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroBeatAlignRetroPlanPanel", function(){
(function(){
var panel = document.getElementById('retroBeatAlignRetroPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroBeatAlignRetroPlan-card';
var l = document.createElement('div');
l.className = 'retroBeatAlignRetroPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroBeatAlignRetroPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroBeatAlignRetroPlanPanel=function renderRetroBeatAlignRetroPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroBeatAlignRetroPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroBeatAlignRetroPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroBeatAlignRetroPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroBeatAlignRetroPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroBeatAlignRetroPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroPixelFontSelfmadePlanPanel", function(){
(function(){
var panel = document.getElementById('retroPixelFontSelfmadePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroPixelFontSelfmadePlan-card';
var l = document.createElement('div');
l.className = 'retroPixelFontSelfmadePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroPixelFontSelfmadePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroPixelFontSelfmadePlanPanel=function renderRetroPixelFontSelfmadePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroPixelFontSelfmadePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroPixelFontSelfmadePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroPixelFontSelfmadePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroPixelFontSelfmadePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroPixelFontSelfmadePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroOrangeTextEndingPlanPanel", function(){
(function(){
var panel = document.getElementById('retroOrangeTextEndingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroOrangeTextEndingPlan-card';
var l = document.createElement('div');
l.className = 'retroOrangeTextEndingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroOrangeTextEndingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroOrangeTextEndingPlanPanel=function renderRetroOrangeTextEndingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroOrangeTextEndingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroOrangeTextEndingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroOrangeTextEndingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroOrangeTextEndingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroOrangeTextEndingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroScanlineTextReadablePlanPanel", function(){
(function(){
var panel = document.getElementById('retroScanlineTextReadablePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroScanlineTextReadablePlan-card';
var l = document.createElement('div');
l.className = 'retroScanlineTextReadablePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroScanlineTextReadablePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroScanlineTextReadablePlanPanel=function renderRetroScanlineTextReadablePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroScanlineTextReadablePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroScanlineTextReadablePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroScanlineTextReadablePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroScanlineTextReadablePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroScanlineTextReadablePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroTemplateSegmentChainPlanPanel", function(){
(function(){
var panel = document.getElementById('retroTemplateSegmentChainPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroTemplateSegmentChainPlan-card';
var l = document.createElement('div');
l.className = 'retroTemplateSegmentChainPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroTemplateSegmentChainPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroTemplateSegmentChainPlanPanel=function renderRetroTemplateSegmentChainPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroTemplateSegmentChainPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroTemplateSegmentChainPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroTemplateSegmentChainPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroTemplateSegmentChainPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroTemplateSegmentChainPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroOneClickRetroMvPlanPanel", function(){
(function(){
var panel = document.getElementById('retroOneClickRetroMvPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroOneClickRetroMvPlan-card';
var l = document.createElement('div');
l.className = 'retroOneClickRetroMvPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroOneClickRetroMvPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroOneClickRetroMvPlanPanel=function renderRetroOneClickRetroMvPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroOneClickRetroMvPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroOneClickRetroMvPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroOneClickRetroMvPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroOneClickRetroMvPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroOneClickRetroMvPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroParamGagPayoffPlanPanel", function(){
(function(){
var panel = document.getElementById('retroParamGagPayoffPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroParamGagPayoffPlan-card';
var l = document.createElement('div');
l.className = 'retroParamGagPayoffPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroParamGagPayoffPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroParamGagPayoffPlanPanel=function renderRetroParamGagPayoffPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroParamGagPayoffPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroParamGagPayoffPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroParamGagPayoffPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroParamGagPayoffPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroParamGagPayoffPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroFlickerPhotosensitivePlanPanel", function(){
(function(){
var panel = document.getElementById('retroFlickerPhotosensitivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroFlickerPhotosensitivePlan-card';
var l = document.createElement('div');
l.className = 'retroFlickerPhotosensitivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroFlickerPhotosensitivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroFlickerPhotosensitivePlanPanel=function renderRetroFlickerPhotosensitivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroFlickerPhotosensitivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroFlickerPhotosensitivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroFlickerPhotosensitivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroFlickerPhotosensitivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroFlickerPhotosensitivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRetroLoudnessPlanPanel", function(){
(function(){
var panel = document.getElementById('retroRetroLoudnessPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRetroLoudnessPlan-card';
var l = document.createElement('div');
l.className = 'retroRetroLoudnessPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRetroLoudnessPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRetroLoudnessPlanPanel=function renderRetroRetroLoudnessPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRetroLoudnessPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRetroLoudnessPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRetroLoudnessPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRetroLoudnessPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRetroLoudnessPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRetroExportSpecPlanPanel", function(){
(function(){
var panel = document.getElementById('retroRetroExportSpecPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRetroExportSpecPlan-card';
var l = document.createElement('div');
l.className = 'retroRetroExportSpecPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRetroExportSpecPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRetroExportSpecPlanPanel=function renderRetroRetroExportSpecPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRetroExportSpecPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRetroExportSpecPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRetroExportSpecPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRetroExportSpecPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRetroExportSpecPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRetroAcceptanceReportPlanPanel", function(){
(function(){
var panel = document.getElementById('retroRetroAcceptanceReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRetroAcceptanceReportPlan-card';
var l = document.createElement('div');
l.className = 'retroRetroAcceptanceReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRetroAcceptanceReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRetroAcceptanceReportPlanPanel=function renderRetroRetroAcceptanceReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRetroAcceptanceReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRetroAcceptanceReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRetroAcceptanceReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRetroAcceptanceReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRetroAcceptanceReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroChiptuneArrangementPlanPanel", function(){
(function(){
var panel = document.getElementById('retroChiptuneArrangementPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroChiptuneArrangementPlan-card';
var l = document.createElement('div');
l.className = 'retroChiptuneArrangementPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroChiptuneArrangementPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroChiptuneArrangementPlanPanel=function renderRetroChiptuneArrangementPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroChiptuneArrangementPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroChiptuneArrangementPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroChiptuneArrangementPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroChiptuneArrangementPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroChiptuneArrangementPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroPulseHarmonyPlanPanel", function(){
(function(){
var panel = document.getElementById('retroPulseHarmonyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroPulseHarmonyPlan-card';
var l = document.createElement('div');
l.className = 'retroPulseHarmonyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroPulseHarmonyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroPulseHarmonyPlanPanel=function renderRetroPulseHarmonyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroPulseHarmonyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroPulseHarmonyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroPulseHarmonyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroPulseHarmonyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroPulseHarmonyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroDmcSampleLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('retroDmcSampleLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroDmcSampleLayerPlan-card';
var l = document.createElement('div');
l.className = 'retroDmcSampleLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroDmcSampleLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroDmcSampleLayerPlanPanel=function renderRetroDmcSampleLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroDmcSampleLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroDmcSampleLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroDmcSampleLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroDmcSampleLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroDmcSampleLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRetroLyricLayoutPlanPanel", function(){
(function(){
var panel = document.getElementById('retroRetroLyricLayoutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRetroLyricLayoutPlan-card';
var l = document.createElement('div');
l.className = 'retroRetroLyricLayoutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRetroLyricLayoutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRetroLyricLayoutPlanPanel=function renderRetroRetroLyricLayoutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRetroLyricLayoutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRetroLyricLayoutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRetroLyricLayoutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRetroLyricLayoutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRetroLyricLayoutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRetroTemplateAcceptancePlanPanel", function(){
(function(){
var panel = document.getElementById('retroRetroTemplateAcceptancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRetroTemplateAcceptancePlan-card';
var l = document.createElement('div');
l.className = 'retroRetroTemplateAcceptancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRetroTemplateAcceptancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRetroTemplateAcceptancePlanPanel=function renderRetroRetroTemplateAcceptancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRetroTemplateAcceptancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRetroTemplateAcceptancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRetroTemplateAcceptancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRetroTemplateAcceptancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRetroTemplateAcceptancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroRetroMvFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('retroRetroMvFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroRetroMvFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'retroRetroMvFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroRetroMvFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroRetroMvFinalComparePlanPanel=function renderRetroRetroMvFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroRetroMvFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroRetroMvFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroRetroMvFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroRetroMvFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroRetroMvFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paManifestTrioPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paManifestTrioPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paManifestTrioPlan-card';
var l = document.createElement('div');
l.className = 'c2paManifestTrioPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paManifestTrioPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paManifestTrioPlanPanel=function renderC2paManifestTrioPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paManifestTrioPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paManifestTrioPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paManifestTrioPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paManifestTrioPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paManifestTrioPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paHardBindingPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paHardBindingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paHardBindingPlan-card';
var l = document.createElement('div');
l.className = 'c2paHardBindingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paHardBindingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paHardBindingPlanPanel=function renderC2paHardBindingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paHardBindingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paHardBindingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paHardBindingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paHardBindingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paHardBindingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paActionsSourcePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paActionsSourcePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paActionsSourcePlan-card';
var l = document.createElement('div');
l.className = 'c2paActionsSourcePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paActionsSourcePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paActionsSourcePlanPanel=function renderC2paActionsSourcePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paActionsSourcePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paActionsSourcePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paActionsSourcePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paActionsSourcePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paActionsSourcePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paSoftWatermarkPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paSoftWatermarkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paSoftWatermarkPlan-card';
var l = document.createElement('div');
l.className = 'c2paSoftWatermarkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paSoftWatermarkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paSoftWatermarkPlanPanel=function renderC2paSoftWatermarkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paSoftWatermarkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paSoftWatermarkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paSoftWatermarkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paSoftWatermarkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paSoftWatermarkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paSoftFingerprintPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paSoftFingerprintPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paSoftFingerprintPlan-card';
var l = document.createElement('div');
l.className = 'c2paSoftFingerprintPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paSoftFingerprintPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paSoftFingerprintPlanPanel=function renderC2paSoftFingerprintPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paSoftFingerprintPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paSoftFingerprintPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paSoftFingerprintPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paSoftFingerprintPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paSoftFingerprintPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paDurableRecoveryPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paDurableRecoveryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paDurableRecoveryPlan-card';
var l = document.createElement('div');
l.className = 'c2paDurableRecoveryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paDurableRecoveryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paDurableRecoveryPlanPanel=function renderC2paDurableRecoveryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paDurableRecoveryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paDurableRecoveryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paDurableRecoveryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paDurableRecoveryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paDurableRecoveryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paRedactionTrustPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paRedactionTrustPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paRedactionTrustPlan-card';
var l = document.createElement('div');
l.className = 'c2paRedactionTrustPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paRedactionTrustPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paRedactionTrustPlanPanel=function renderC2paRedactionTrustPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paRedactionTrustPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paRedactionTrustPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paRedactionTrustPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paRedactionTrustPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paRedactionTrustPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paCredentialAcceptancePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paCredentialAcceptancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paCredentialAcceptancePlan-card';
var l = document.createElement('div');
l.className = 'c2paCredentialAcceptancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paCredentialAcceptancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paCredentialAcceptancePlanPanel=function renderC2paCredentialAcceptancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paCredentialAcceptancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paCredentialAcceptancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paCredentialAcceptancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paCredentialAcceptancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paCredentialAcceptancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paAssertionDigestPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paAssertionDigestPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paAssertionDigestPlan-card';
var l = document.createElement('div');
l.className = 'c2paAssertionDigestPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paAssertionDigestPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paAssertionDigestPlanPanel=function renderC2paAssertionDigestPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paAssertionDigestPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paAssertionDigestPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paAssertionDigestPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paAssertionDigestPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paAssertionDigestPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paCreatedGatheredPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paCreatedGatheredPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paCreatedGatheredPlan-card';
var l = document.createElement('div');
l.className = 'c2paCreatedGatheredPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paCreatedGatheredPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paCreatedGatheredPlanPanel=function renderC2paCreatedGatheredPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paCreatedGatheredPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paCreatedGatheredPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paCreatedGatheredPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paCreatedGatheredPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paCreatedGatheredPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paCoseAlgorithmPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paCoseAlgorithmPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paCoseAlgorithmPlan-card';
var l = document.createElement('div');
l.className = 'c2paCoseAlgorithmPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paCoseAlgorithmPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paCoseAlgorithmPlanPanel=function renderC2paCoseAlgorithmPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paCoseAlgorithmPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paCoseAlgorithmPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paCoseAlgorithmPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paCoseAlgorithmPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paCoseAlgorithmPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paExclusionRangePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paExclusionRangePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paExclusionRangePlan-card';
var l = document.createElement('div');
l.className = 'c2paExclusionRangePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paExclusionRangePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paExclusionRangePlanPanel=function renderC2paExclusionRangePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paExclusionRangePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paExclusionRangePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paExclusionRangePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paExclusionRangePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paExclusionRangePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paIngredientChainPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paIngredientChainPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paIngredientChainPlan-card';
var l = document.createElement('div');
l.className = 'c2paIngredientChainPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paIngredientChainPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paIngredientChainPlanPanel=function renderC2paIngredientChainPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paIngredientChainPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paIngredientChainPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paIngredientChainPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paIngredientChainPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paIngredientChainPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paSourceTypeVocabPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paSourceTypeVocabPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paSourceTypeVocabPlan-card';
var l = document.createElement('div');
l.className = 'c2paSourceTypeVocabPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paSourceTypeVocabPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paSourceTypeVocabPlanPanel=function renderC2paSourceTypeVocabPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paSourceTypeVocabPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paSourceTypeVocabPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paSourceTypeVocabPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paSourceTypeVocabPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paSourceTypeVocabPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paWatermarkPayloadPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paWatermarkPayloadPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paWatermarkPayloadPlan-card';
var l = document.createElement('div');
l.className = 'c2paWatermarkPayloadPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paWatermarkPayloadPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paWatermarkPayloadPlanPanel=function renderC2paWatermarkPayloadPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paWatermarkPayloadPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paWatermarkPayloadPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paWatermarkPayloadPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paWatermarkPayloadPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paWatermarkPayloadPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paFalseMatchRatePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paFalseMatchRatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paFalseMatchRatePlan-card';
var l = document.createElement('div');
l.className = 'c2paFalseMatchRatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paFalseMatchRatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paFalseMatchRatePlanPanel=function renderC2paFalseMatchRatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paFalseMatchRatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paFalseMatchRatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paFalseMatchRatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paFalseMatchRatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paFalseMatchRatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paResolutionApiPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paResolutionApiPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paResolutionApiPlan-card';
var l = document.createElement('div');
l.className = 'c2paResolutionApiPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paResolutionApiPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paResolutionApiPlanPanel=function renderC2paResolutionApiPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paResolutionApiPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paResolutionApiPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paResolutionApiPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paResolutionApiPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paResolutionApiPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paRecoveredGradingPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paRecoveredGradingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paRecoveredGradingPlan-card';
var l = document.createElement('div');
l.className = 'c2paRecoveredGradingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paRecoveredGradingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paRecoveredGradingPlanPanel=function renderC2paRecoveredGradingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paRecoveredGradingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paRecoveredGradingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paRecoveredGradingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paRecoveredGradingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paRecoveredGradingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paTrustWordingPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paTrustWordingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paTrustWordingPlan-card';
var l = document.createElement('div');
l.className = 'c2paTrustWordingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paTrustWordingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paTrustWordingPlanPanel=function renderC2paTrustWordingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paTrustWordingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paTrustWordingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paTrustWordingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paTrustWordingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paTrustWordingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paCertChainPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paCertChainPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paCertChainPlan-card';
var l = document.createElement('div');
l.className = 'c2paCertChainPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paCertChainPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paCertChainPlanPanel=function renderC2paCertChainPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paCertChainPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paCertChainPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paCertChainPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paCertChainPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paCertChainPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paTimestampPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paTimestampPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paTimestampPlan-card';
var l = document.createElement('div');
l.className = 'c2paTimestampPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paTimestampPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paTimestampPlanPanel=function renderC2paTimestampPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paTimestampPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paTimestampPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paTimestampPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paTimestampPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paTimestampPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paSerializationPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paSerializationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paSerializationPlan-card';
var l = document.createElement('div');
l.className = 'c2paSerializationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paSerializationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paSerializationPlanPanel=function renderC2paSerializationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paSerializationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paSerializationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paSerializationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paSerializationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paSerializationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paExternalStorePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paExternalStorePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paExternalStorePlan-card';
var l = document.createElement('div');
l.className = 'c2paExternalStorePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paExternalStorePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paExternalStorePlanPanel=function renderC2paExternalStorePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paExternalStorePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paExternalStorePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paExternalStorePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paExternalStorePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paExternalStorePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paC2paFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paC2paFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paC2paFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'c2paC2paFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paC2paFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paC2paFinalComparePlanPanel=function renderC2paC2paFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paC2paFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paC2paFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paC2paFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paC2paFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paC2paFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paProvenanceLinkPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paProvenanceLinkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paProvenanceLinkPlan-card';
var l = document.createElement('div');
l.className = 'c2paProvenanceLinkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paProvenanceLinkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paProvenanceLinkPlanPanel=function renderC2paProvenanceLinkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paProvenanceLinkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paProvenanceLinkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paProvenanceLinkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paProvenanceLinkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paProvenanceLinkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paDistributionGatePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paDistributionGatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paDistributionGatePlan-card';
var l = document.createElement('div');
l.className = 'c2paDistributionGatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paDistributionGatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paDistributionGatePlanPanel=function renderC2paDistributionGatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paDistributionGatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paDistributionGatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paDistributionGatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paDistributionGatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paDistributionGatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paTranscodeStripPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paTranscodeStripPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paTranscodeStripPlan-card';
var l = document.createElement('div');
l.className = 'c2paTranscodeStripPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paTranscodeStripPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paTranscodeStripPlanPanel=function renderC2paTranscodeStripPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paTranscodeStripPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paTranscodeStripPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paTranscodeStripPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paTranscodeStripPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paTranscodeStripPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paScreenshotRecoveryPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paScreenshotRecoveryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paScreenshotRecoveryPlan-card';
var l = document.createElement('div');
l.className = 'c2paScreenshotRecoveryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paScreenshotRecoveryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paScreenshotRecoveryPlanPanel=function renderC2paScreenshotRecoveryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paScreenshotRecoveryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paScreenshotRecoveryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paScreenshotRecoveryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paScreenshotRecoveryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paScreenshotRecoveryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paReencodeInvalidPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paReencodeInvalidPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paReencodeInvalidPlan-card';
var l = document.createElement('div');
l.className = 'c2paReencodeInvalidPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paReencodeInvalidPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paReencodeInvalidPlanPanel=function renderC2paReencodeInvalidPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paReencodeInvalidPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paReencodeInvalidPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paReencodeInvalidPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paReencodeInvalidPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paReencodeInvalidPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paPlatformTranscodePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paPlatformTranscodePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paPlatformTranscodePlan-card';
var l = document.createElement('div');
l.className = 'c2paPlatformTranscodePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paPlatformTranscodePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paPlatformTranscodePlanPanel=function renderC2paPlatformTranscodePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paPlatformTranscodePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paPlatformTranscodePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paPlatformTranscodePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paPlatformTranscodePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paPlatformTranscodePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paIngredientTracePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paIngredientTracePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paIngredientTracePlan-card';
var l = document.createElement('div');
l.className = 'c2paIngredientTracePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paIngredientTracePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paIngredientTracePlanPanel=function renderC2paIngredientTracePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paIngredientTracePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paIngredientTracePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paIngredientTracePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paIngredientTracePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paIngredientTracePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paSignerGeneratorPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paSignerGeneratorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paSignerGeneratorPlan-card';
var l = document.createElement('div');
l.className = 'c2paSignerGeneratorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paSignerGeneratorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paSignerGeneratorPlanPanel=function renderC2paSignerGeneratorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paSignerGeneratorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paSignerGeneratorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paSignerGeneratorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paSignerGeneratorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paSignerGeneratorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paAlgorithmStrengthPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paAlgorithmStrengthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paAlgorithmStrengthPlan-card';
var l = document.createElement('div');
l.className = 'c2paAlgorithmStrengthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paAlgorithmStrengthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paAlgorithmStrengthPlanPanel=function renderC2paAlgorithmStrengthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paAlgorithmStrengthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paAlgorithmStrengthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paAlgorithmStrengthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paAlgorithmStrengthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paAlgorithmStrengthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paRegistryScalePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paRegistryScalePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paRegistryScalePlan-card';
var l = document.createElement('div');
l.className = 'c2paRegistryScalePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paRegistryScalePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paRegistryScalePlanPanel=function renderC2paRegistryScalePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paRegistryScalePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paRegistryScalePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paRegistryScalePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paRegistryScalePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paRegistryScalePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paRecoveryPermissionPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paRecoveryPermissionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paRecoveryPermissionPlan-card';
var l = document.createElement('div');
l.className = 'c2paRecoveryPermissionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paRecoveryPermissionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paRecoveryPermissionPlanPanel=function renderC2paRecoveryPermissionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paRecoveryPermissionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paRecoveryPermissionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paRecoveryPermissionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paRecoveryPermissionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paRecoveryPermissionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paBatchVerifyPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paBatchVerifyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paBatchVerifyPlan-card';
var l = document.createElement('div');
l.className = 'c2paBatchVerifyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paBatchVerifyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paBatchVerifyPlanPanel=function renderC2paBatchVerifyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paBatchVerifyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paBatchVerifyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paBatchVerifyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paBatchVerifyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paBatchVerifyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paVerifyFailLoudPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paVerifyFailLoudPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paVerifyFailLoudPlan-card';
var l = document.createElement('div');
l.className = 'c2paVerifyFailLoudPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paVerifyFailLoudPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paVerifyFailLoudPlanPanel=function renderC2paVerifyFailLoudPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paVerifyFailLoudPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paVerifyFailLoudPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paVerifyFailLoudPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paVerifyFailLoudPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paVerifyFailLoudPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paReportGradingPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paReportGradingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paReportGradingPlan-card';
var l = document.createElement('div');
l.className = 'c2paReportGradingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paReportGradingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paReportGradingPlanPanel=function renderC2paReportGradingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paReportGradingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paReportGradingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paReportGradingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paReportGradingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paReportGradingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paEditedActionsPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paEditedActionsPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paEditedActionsPlan-card';
var l = document.createElement('div');
l.className = 'c2paEditedActionsPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paEditedActionsPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paEditedActionsPlanPanel=function renderC2paEditedActionsPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paEditedActionsPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paEditedActionsPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paEditedActionsPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paEditedActionsPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paEditedActionsPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paCropActionPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paCropActionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paCropActionPlan-card';
var l = document.createElement('div');
l.className = 'c2paCropActionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paCropActionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paCropActionPlanPanel=function renderC2paCropActionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paCropActionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paCropActionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paCropActionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paCropActionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paCropActionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paColorActionPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paColorActionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paColorActionPlan-card';
var l = document.createElement('div');
l.className = 'c2paColorActionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paColorActionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paColorActionPlanPanel=function renderC2paColorActionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paColorActionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paColorActionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paColorActionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paColorActionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paColorActionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paAiSourceFlagPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paAiSourceFlagPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paAiSourceFlagPlan-card';
var l = document.createElement('div');
l.className = 'c2paAiSourceFlagPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paAiSourceFlagPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paAiSourceFlagPlanPanel=function renderC2paAiSourceFlagPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paAiSourceFlagPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paAiSourceFlagPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paAiSourceFlagPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paAiSourceFlagPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paAiSourceFlagPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paCameraSourcePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paCameraSourcePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paCameraSourcePlan-card';
var l = document.createElement('div');
l.className = 'c2paCameraSourcePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paCameraSourcePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paCameraSourcePlanPanel=function renderC2paCameraSourcePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paCameraSourcePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paCameraSourcePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paCameraSourcePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paCameraSourcePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paCameraSourcePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paHashDataPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paHashDataPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paHashDataPlan-card';
var l = document.createElement('div');
l.className = 'c2paHashDataPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paHashDataPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paHashDataPlanPanel=function renderC2paHashDataPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paHashDataPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paHashDataPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paHashDataPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paHashDataPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paHashDataPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paClaimGeneratorPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paClaimGeneratorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paClaimGeneratorPlan-card';
var l = document.createElement('div');
l.className = 'c2paClaimGeneratorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paClaimGeneratorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paClaimGeneratorPlanPanel=function renderC2paClaimGeneratorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paClaimGeneratorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paClaimGeneratorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paClaimGeneratorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paClaimGeneratorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paClaimGeneratorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paSoftBindingScopePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paSoftBindingScopePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paSoftBindingScopePlan-card';
var l = document.createElement('div');
l.className = 'c2paSoftBindingScopePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paSoftBindingScopePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paSoftBindingScopePlanPanel=function renderC2paSoftBindingScopePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paSoftBindingScopePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paSoftBindingScopePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paSoftBindingScopePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paSoftBindingScopePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paSoftBindingScopePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paWatermarkEmbedPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paWatermarkEmbedPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paWatermarkEmbedPlan-card';
var l = document.createElement('div');
l.className = 'c2paWatermarkEmbedPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paWatermarkEmbedPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paWatermarkEmbedPlanPanel=function renderC2paWatermarkEmbedPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paWatermarkEmbedPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paWatermarkEmbedPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paWatermarkEmbedPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paWatermarkEmbedPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paWatermarkEmbedPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paFingerprintArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paFingerprintArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paFingerprintArchivePlan-card';
var l = document.createElement('div');
l.className = 'c2paFingerprintArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paFingerprintArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paFingerprintArchivePlanPanel=function renderC2paFingerprintArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paFingerprintArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paFingerprintArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paFingerprintArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paFingerprintArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paFingerprintArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paC2paTemplatePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paC2paTemplatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paC2paTemplatePlan-card';
var l = document.createElement('div');
l.className = 'c2paC2paTemplatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paC2paTemplatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paC2paTemplatePlanPanel=function renderC2paC2paTemplatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paC2paTemplatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paC2paTemplatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paC2paTemplatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paC2paTemplatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paC2paTemplatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paExportPrecheckPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paExportPrecheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paExportPrecheckPlan-card';
var l = document.createElement('div');
l.className = 'c2paExportPrecheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paExportPrecheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paExportPrecheckPlanPanel=function renderC2paExportPrecheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paExportPrecheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paExportPrecheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paExportPrecheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paExportPrecheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paExportPrecheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paThreeLayerRatePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paThreeLayerRatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paThreeLayerRatePlan-card';
var l = document.createElement('div');
l.className = 'c2paThreeLayerRatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paThreeLayerRatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paThreeLayerRatePlanPanel=function renderC2paThreeLayerRatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paThreeLayerRatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paThreeLayerRatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paThreeLayerRatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paThreeLayerRatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paThreeLayerRatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paRecoveryDrillPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paRecoveryDrillPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paRecoveryDrillPlan-card';
var l = document.createElement('div');
l.className = 'c2paRecoveryDrillPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paRecoveryDrillPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paRecoveryDrillPlanPanel=function renderC2paRecoveryDrillPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paRecoveryDrillPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paRecoveryDrillPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paRecoveryDrillPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paRecoveryDrillPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paRecoveryDrillPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paComplianceMarkPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paComplianceMarkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paComplianceMarkPlan-card';
var l = document.createElement('div');
l.className = 'c2paComplianceMarkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paComplianceMarkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paComplianceMarkPlanPanel=function renderC2paComplianceMarkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paComplianceMarkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paComplianceMarkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paComplianceMarkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paComplianceMarkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paComplianceMarkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paUserCertGuidePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paUserCertGuidePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paUserCertGuidePlan-card';
var l = document.createElement('div');
l.className = 'c2paUserCertGuidePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paUserCertGuidePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paUserCertGuidePlanPanel=function renderC2paUserCertGuidePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paUserCertGuidePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paUserCertGuidePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paUserCertGuidePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paUserCertGuidePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paUserCertGuidePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paPrivateKeyZeroPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paPrivateKeyZeroPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paPrivateKeyZeroPlan-card';
var l = document.createElement('div');
l.className = 'c2paPrivateKeyZeroPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paPrivateKeyZeroPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paPrivateKeyZeroPlanPanel=function renderC2paPrivateKeyZeroPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paPrivateKeyZeroPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paPrivateKeyZeroPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paPrivateKeyZeroPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paPrivateKeyZeroPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paPrivateKeyZeroPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paSoftAlgoRegisterPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paSoftAlgoRegisterPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paSoftAlgoRegisterPlan-card';
var l = document.createElement('div');
l.className = 'c2paSoftAlgoRegisterPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paSoftAlgoRegisterPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paSoftAlgoRegisterPlanPanel=function renderC2paSoftAlgoRegisterPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paSoftAlgoRegisterPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paSoftAlgoRegisterPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paSoftAlgoRegisterPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paSoftAlgoRegisterPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paSoftAlgoRegisterPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paAcceptanceReportPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paAcceptanceReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paAcceptanceReportPlan-card';
var l = document.createElement('div');
l.className = 'c2paAcceptanceReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paAcceptanceReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paAcceptanceReportPlanPanel=function renderC2paAcceptanceReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paAcceptanceReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paAcceptanceReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paAcceptanceReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paAcceptanceReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paAcceptanceReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paFinalCompare2PlanPanel", function(){
(function(){
var panel = document.getElementById('c2paFinalCompare2PlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paFinalCompare2Plan-card';
var l = document.createElement('div');
l.className = 'c2paFinalCompare2Plan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paFinalCompare2Plan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paFinalCompare2PlanPanel=function renderC2paFinalCompare2PlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paFinalCompare2PlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paFinalCompare2PlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paFinalCompare2PlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paFinalCompare2Plan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paFinalCompare2Plan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paManifestStorePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paManifestStorePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paManifestStorePlan-card';
var l = document.createElement('div');
l.className = 'c2paManifestStorePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paManifestStorePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paManifestStorePlanPanel=function renderC2paManifestStorePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paManifestStorePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paManifestStorePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paManifestStorePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paManifestStorePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paManifestStorePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paMp4BoxPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paMp4BoxPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paMp4BoxPlan-card';
var l = document.createElement('div');
l.className = 'c2paMp4BoxPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paMp4BoxPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paMp4BoxPlanPanel=function renderC2paMp4BoxPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paMp4BoxPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paMp4BoxPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paMp4BoxPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paMp4BoxPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paMp4BoxPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paJpegApp11PlanPanel", function(){
(function(){
var panel = document.getElementById('c2paJpegApp11PlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paJpegApp11Plan-card';
var l = document.createElement('div');
l.className = 'c2paJpegApp11Plan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paJpegApp11Plan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paJpegApp11PlanPanel=function renderC2paJpegApp11PlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paJpegApp11PlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paJpegApp11PlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paJpegApp11PlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paJpegApp11Plan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paJpegApp11Plan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paIngredientHashPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paIngredientHashPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paIngredientHashPlan-card';
var l = document.createElement('div');
l.className = 'c2paIngredientHashPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paIngredientHashPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paIngredientHashPlanPanel=function renderC2paIngredientHashPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paIngredientHashPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paIngredientHashPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paIngredientHashPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paIngredientHashPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paIngredientHashPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paActionOrderPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paActionOrderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paActionOrderPlan-card';
var l = document.createElement('div');
l.className = 'c2paActionOrderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paActionOrderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paActionOrderPlanPanel=function renderC2paActionOrderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paActionOrderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paActionOrderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paActionOrderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paActionOrderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paActionOrderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paRedactionListPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paRedactionListPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paRedactionListPlan-card';
var l = document.createElement('div');
l.className = 'c2paRedactionListPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paRedactionListPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paRedactionListPlanPanel=function renderC2paRedactionListPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paRedactionListPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paRedactionListPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paRedactionListPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paRedactionListPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paRedactionListPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paTrustBoundaryPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paTrustBoundaryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paTrustBoundaryPlan-card';
var l = document.createElement('div');
l.className = 'c2paTrustBoundaryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paTrustBoundaryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paTrustBoundaryPlanPanel=function renderC2paTrustBoundaryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paTrustBoundaryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paTrustBoundaryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paTrustBoundaryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paTrustBoundaryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paTrustBoundaryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paEuArticle50PlanPanel", function(){
(function(){
var panel = document.getElementById('c2paEuArticle50PlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paEuArticle50Plan-card';
var l = document.createElement('div');
l.className = 'c2paEuArticle50Plan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paEuArticle50Plan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paEuArticle50PlanPanel=function renderC2paEuArticle50PlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paEuArticle50PlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paEuArticle50PlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paEuArticle50PlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paEuArticle50Plan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paEuArticle50Plan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paNoGlobalRegistryPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paNoGlobalRegistryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paNoGlobalRegistryPlan-card';
var l = document.createElement('div');
l.className = 'c2paNoGlobalRegistryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paNoGlobalRegistryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paNoGlobalRegistryPlanPanel=function renderC2paNoGlobalRegistryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paNoGlobalRegistryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paNoGlobalRegistryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paNoGlobalRegistryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paNoGlobalRegistryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paNoGlobalRegistryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paSoftNotHardPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paSoftNotHardPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paSoftNotHardPlan-card';
var l = document.createElement('div');
l.className = 'c2paSoftNotHardPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paSoftNotHardPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paSoftNotHardPlanPanel=function renderC2paSoftNotHardPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paSoftNotHardPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paSoftNotHardPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paSoftNotHardPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paSoftNotHardPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paSoftNotHardPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paOneByteCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paOneByteCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paOneByteCheckPlan-card';
var l = document.createElement('div');
l.className = 'c2paOneByteCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paOneByteCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paOneByteCheckPlanPanel=function renderC2paOneByteCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paOneByteCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paOneByteCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paOneByteCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paOneByteCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paOneByteCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paManifestValidationPlanPanel", function(){
(function(){
var panel = document.getElementById('c2paManifestValidationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paManifestValidationPlan-card';
var l = document.createElement('div');
l.className = 'c2paManifestValidationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paManifestValidationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paManifestValidationPlanPanel=function renderC2paManifestValidationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paManifestValidationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paManifestValidationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paManifestValidationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paManifestValidationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paManifestValidationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paTemplateAcceptancePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paTemplateAcceptancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paTemplateAcceptancePlan-card';
var l = document.createElement('div');
l.className = 'c2paTemplateAcceptancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paTemplateAcceptancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paTemplateAcceptancePlanPanel=function renderC2paTemplateAcceptancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paTemplateAcceptancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paTemplateAcceptancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paTemplateAcceptancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paTemplateAcceptancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paTemplateAcceptancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("c2paC2paMvFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('c2paC2paMvFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'c2paC2paMvFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'c2paC2paMvFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'c2paC2paMvFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderC2paC2paMvFinalComparePlanPanel=function renderC2paC2paMvFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('c2paC2paMvFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('c2paC2paMvFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('c2paC2paMvFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'c2paC2paMvFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'c2paC2paMvFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxTrioSignalChainPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxTrioSignalChainPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxTrioSignalChainPlan-card';
var l = document.createElement('div');
l.className = 'icvfxTrioSignalChainPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxTrioSignalChainPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxTrioSignalChainPlanPanel=function renderIcvfxTrioSignalChainPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxTrioSignalChainPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxTrioSignalChainPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxTrioSignalChainPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxTrioSignalChainPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxTrioSignalChainPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxInnerOuterFrustumPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxInnerOuterFrustumPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxInnerOuterFrustumPlan-card';
var l = document.createElement('div');
l.className = 'icvfxInnerOuterFrustumPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxInnerOuterFrustumPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxInnerOuterFrustumPlanPanel=function renderIcvfxInnerOuterFrustumPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxInnerOuterFrustumPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxInnerOuterFrustumPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxInnerOuterFrustumPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxInnerOuterFrustumPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxInnerOuterFrustumPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxLatencyIntegerFramePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxLatencyIntegerFramePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxLatencyIntegerFramePlan-card';
var l = document.createElement('div');
l.className = 'icvfxLatencyIntegerFramePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxLatencyIntegerFramePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxLatencyIntegerFramePlanPanel=function renderIcvfxLatencyIntegerFramePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxLatencyIntegerFramePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxLatencyIntegerFramePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxLatencyIntegerFramePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxLatencyIntegerFramePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxLatencyIntegerFramePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxMoireDoubleGridPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxMoireDoubleGridPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxMoireDoubleGridPlan-card';
var l = document.createElement('div');
l.className = 'icvfxMoireDoubleGridPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxMoireDoubleGridPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxMoireDoubleGridPlanPanel=function renderIcvfxMoireDoubleGridPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxMoireDoubleGridPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxMoireDoubleGridPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxMoireDoubleGridPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxMoireDoubleGridPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxMoireDoubleGridPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxGenlockRefreshPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxGenlockRefreshPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxGenlockRefreshPlan-card';
var l = document.createElement('div');
l.className = 'icvfxGenlockRefreshPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxGenlockRefreshPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxGenlockRefreshPlanPanel=function renderIcvfxGenlockRefreshPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxGenlockRefreshPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxGenlockRefreshPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxGenlockRefreshPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxGenlockRefreshPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxGenlockRefreshPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxWallCameraColorPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxWallCameraColorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxWallCameraColorPlan-card';
var l = document.createElement('div');
l.className = 'icvfxWallCameraColorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxWallCameraColorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxWallCameraColorPlanPanel=function renderIcvfxWallCameraColorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxWallCameraColorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxWallCameraColorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxWallCameraColorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxWallCameraColorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxWallCameraColorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxLensCalibrationResidualPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxLensCalibrationResidualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxLensCalibrationResidualPlan-card';
var l = document.createElement('div');
l.className = 'icvfxLensCalibrationResidualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxLensCalibrationResidualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxLensCalibrationResidualPlanPanel=function renderIcvfxLensCalibrationResidualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxLensCalibrationResidualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxLensCalibrationResidualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxLensCalibrationResidualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxLensCalibrationResidualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxLensCalibrationResidualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxStagePrevisAcceptancePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxStagePrevisAcceptancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxStagePrevisAcceptancePlan-card';
var l = document.createElement('div');
l.className = 'icvfxStagePrevisAcceptancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxStagePrevisAcceptancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxStagePrevisAcceptancePlanPanel=function renderIcvfxStagePrevisAcceptancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxStagePrevisAcceptancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxStagePrevisAcceptancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxStagePrevisAcceptancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxStagePrevisAcceptancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxStagePrevisAcceptancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxEncoderFocusZoomPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxEncoderFocusZoomPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxEncoderFocusZoomPlan-card';
var l = document.createElement('div');
l.className = 'icvfxEncoderFocusZoomPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxEncoderFocusZoomPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxEncoderFocusZoomPlanPanel=function renderIcvfxEncoderFocusZoomPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxEncoderFocusZoomPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxEncoderFocusZoomPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxEncoderFocusZoomPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxEncoderFocusZoomPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxEncoderFocusZoomPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxOutsideInTrackingPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxOutsideInTrackingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxOutsideInTrackingPlan-card';
var l = document.createElement('div');
l.className = 'icvfxOutsideInTrackingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxOutsideInTrackingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxOutsideInTrackingPlanPanel=function renderIcvfxOutsideInTrackingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxOutsideInTrackingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxOutsideInTrackingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxOutsideInTrackingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxOutsideInTrackingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxOutsideInTrackingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxInsideOutTrackingPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxInsideOutTrackingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxInsideOutTrackingPlan-card';
var l = document.createElement('div');
l.className = 'icvfxInsideOutTrackingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxInsideOutTrackingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxInsideOutTrackingPlanPanel=function renderIcvfxInsideOutTrackingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxInsideOutTrackingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxInsideOutTrackingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxInsideOutTrackingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxInsideOutTrackingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxInsideOutTrackingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxInertialFusionPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxInertialFusionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxInertialFusionPlan-card';
var l = document.createElement('div');
l.className = 'icvfxInertialFusionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxInertialFusionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxInertialFusionPlanPanel=function renderIcvfxInertialFusionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxInertialFusionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxInertialFusionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxInertialFusionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxInertialFusionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxInertialFusionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxLiveLinkBusPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxLiveLinkBusPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxLiveLinkBusPlan-card';
var l = document.createElement('div');
l.className = 'icvfxLiveLinkBusPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxLiveLinkBusPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxLiveLinkBusPlanPanel=function renderIcvfxLiveLinkBusPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxLiveLinkBusPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxLiveLinkBusPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxLiveLinkBusPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxLiveLinkBusPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxLiveLinkBusPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxRenderNodeSplitPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxRenderNodeSplitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxRenderNodeSplitPlan-card';
var l = document.createElement('div');
l.className = 'icvfxRenderNodeSplitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxRenderNodeSplitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxRenderNodeSplitPlanPanel=function renderIcvfxRenderNodeSplitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxRenderNodeSplitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxRenderNodeSplitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxRenderNodeSplitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxRenderNodeSplitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxRenderNodeSplitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxLedProcessorChainPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxLedProcessorChainPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxLedProcessorChainPlan-card';
var l = document.createElement('div');
l.className = 'icvfxLedProcessorChainPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxLedProcessorChainPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxLedProcessorChainPlanPanel=function renderIcvfxLedProcessorChainPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxLedProcessorChainPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxLedProcessorChainPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxLedProcessorChainPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxLedProcessorChainPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxLedProcessorChainPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxTimecodeParallelPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxTimecodeParallelPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxTimecodeParallelPlan-card';
var l = document.createElement('div');
l.className = 'icvfxTimecodeParallelPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxTimecodeParallelPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxTimecodeParallelPlanPanel=function renderIcvfxTimecodeParallelPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxTimecodeParallelPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxTimecodeParallelPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxTimecodeParallelPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxTimecodeParallelPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxTimecodeParallelPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxOffaxisProjectionPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxOffaxisProjectionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxOffaxisProjectionPlan-card';
var l = document.createElement('div');
l.className = 'icvfxOffaxisProjectionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxOffaxisProjectionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxOffaxisProjectionPlanPanel=function renderIcvfxOffaxisProjectionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxOffaxisProjectionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxOffaxisProjectionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxOffaxisProjectionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxOffaxisProjectionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxOffaxisProjectionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxParallaxCorrectnessPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxParallaxCorrectnessPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxParallaxCorrectnessPlan-card';
var l = document.createElement('div');
l.className = 'icvfxParallaxCorrectnessPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxParallaxCorrectnessPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxParallaxCorrectnessPlanPanel=function renderIcvfxParallaxCorrectnessPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxParallaxCorrectnessPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxParallaxCorrectnessPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxParallaxCorrectnessPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxParallaxCorrectnessPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxParallaxCorrectnessPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxWallLightSpillPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxWallLightSpillPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxWallLightSpillPlan-card';
var l = document.createElement('div');
l.className = 'icvfxWallLightSpillPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxWallLightSpillPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxWallLightSpillPlanPanel=function renderIcvfxWallLightSpillPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxWallLightSpillPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxWallLightSpillPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxWallLightSpillPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxWallLightSpillPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxWallLightSpillPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxGreenScreenBoundaryPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxGreenScreenBoundaryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxGreenScreenBoundaryPlan-card';
var l = document.createElement('div');
l.className = 'icvfxGreenScreenBoundaryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxGreenScreenBoundaryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxGreenScreenBoundaryPlanPanel=function renderIcvfxGreenScreenBoundaryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxGreenScreenBoundaryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxGreenScreenBoundaryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxGreenScreenBoundaryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxGreenScreenBoundaryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxGreenScreenBoundaryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxOverscanMarginPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxOverscanMarginPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxOverscanMarginPlan-card';
var l = document.createElement('div');
l.className = 'icvfxOverscanMarginPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxOverscanMarginPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxOverscanMarginPlanPanel=function renderIcvfxOverscanMarginPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxOverscanMarginPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxOverscanMarginPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxOverscanMarginPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxOverscanMarginPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxOverscanMarginPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxOuterDownscaleRatioPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxOuterDownscaleRatioPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxOuterDownscaleRatioPlan-card';
var l = document.createElement('div');
l.className = 'icvfxOuterDownscaleRatioPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxOuterDownscaleRatioPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxOuterDownscaleRatioPlanPanel=function renderIcvfxOuterDownscaleRatioPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxOuterDownscaleRatioPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxOuterDownscaleRatioPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxOuterDownscaleRatioPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxOuterDownscaleRatioPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxOuterDownscaleRatioPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxPanSpeedLimitPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxPanSpeedLimitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxPanSpeedLimitPlan-card';
var l = document.createElement('div');
l.className = 'icvfxPanSpeedLimitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxPanSpeedLimitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxPanSpeedLimitPlanPanel=function renderIcvfxPanSpeedLimitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxPanSpeedLimitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxPanSpeedLimitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxPanSpeedLimitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxPanSpeedLimitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxPanSpeedLimitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxSwimOffsetMeasurePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxSwimOffsetMeasurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxSwimOffsetMeasurePlan-card';
var l = document.createElement('div');
l.className = 'icvfxSwimOffsetMeasurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxSwimOffsetMeasurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxSwimOffsetMeasurePlanPanel=function renderIcvfxSwimOffsetMeasurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxSwimOffsetMeasurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxSwimOffsetMeasurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxSwimOffsetMeasurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxSwimOffsetMeasurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxSwimOffsetMeasurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxPitchDistancePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxPitchDistancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxPitchDistancePlan-card';
var l = document.createElement('div');
l.className = 'icvfxPitchDistancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxPitchDistancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxPitchDistancePlanPanel=function renderIcvfxPitchDistancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxPitchDistancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxPitchDistancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxPitchDistancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxPitchDistancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxPitchDistancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxDepthBlurGridPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxDepthBlurGridPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxDepthBlurGridPlan-card';
var l = document.createElement('div');
l.className = 'icvfxDepthBlurGridPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxDepthBlurGridPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxDepthBlurGridPlanPanel=function renderIcvfxDepthBlurGridPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxDepthBlurGridPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxDepthBlurGridPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxDepthBlurGridPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxDepthBlurGridPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxDepthBlurGridPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxOlpfStrengthPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxOlpfStrengthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxOlpfStrengthPlan-card';
var l = document.createElement('div');
l.className = 'icvfxOlpfStrengthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxOlpfStrengthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxOlpfStrengthPlanPanel=function renderIcvfxOlpfStrengthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxOlpfStrengthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxOlpfStrengthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxOlpfStrengthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxOlpfStrengthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxOlpfStrengthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxShutterRefreshPhasePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxShutterRefreshPhasePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxShutterRefreshPhasePlan-card';
var l = document.createElement('div');
l.className = 'icvfxShutterRefreshPhasePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxShutterRefreshPhasePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxShutterRefreshPhasePlanPanel=function renderIcvfxShutterRefreshPhasePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxShutterRefreshPhasePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxShutterRefreshPhasePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxShutterRefreshPhasePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxShutterRefreshPhasePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxShutterRefreshPhasePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxScanRateBandPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxScanRateBandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxScanRateBandPlan-card';
var l = document.createElement('div');
l.className = 'icvfxScanRateBandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxScanRateBandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxScanRateBandPlanPanel=function renderIcvfxScanRateBandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxScanRateBandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxScanRateBandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxScanRateBandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxScanRateBandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxScanRateBandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxSyncPulseLossPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxSyncPulseLossPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxSyncPulseLossPlan-card';
var l = document.createElement('div');
l.className = 'icvfxSyncPulseLossPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxSyncPulseLossPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxSyncPulseLossPlanPanel=function renderIcvfxSyncPulseLossPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxSyncPulseLossPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxSyncPulseLossPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxSyncPulseLossPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxSyncPulseLossPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxSyncPulseLossPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxRollingBandPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxRollingBandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxRollingBandPlan-card';
var l = document.createElement('div');
l.className = 'icvfxRollingBandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxRollingBandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxRollingBandPlanPanel=function renderIcvfxRollingBandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxRollingBandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxRollingBandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxRollingBandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxRollingBandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxRollingBandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxSkinToneReferencePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxSkinToneReferencePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxSkinToneReferencePlan-card';
var l = document.createElement('div');
l.className = 'icvfxSkinToneReferencePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxSkinToneReferencePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxSkinToneReferencePlanPanel=function renderIcvfxSkinToneReferencePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxSkinToneReferencePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxSkinToneReferencePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxSkinToneReferencePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxSkinToneReferencePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxSkinToneReferencePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxRgbwFillSpectrumPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxRgbwFillSpectrumPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxRgbwFillSpectrumPlan-card';
var l = document.createElement('div');
l.className = 'icvfxRgbwFillSpectrumPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxRgbwFillSpectrumPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxRgbwFillSpectrumPlanPanel=function renderIcvfxRgbwFillSpectrumPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxRgbwFillSpectrumPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxRgbwFillSpectrumPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxRgbwFillSpectrumPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxRgbwFillSpectrumPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxRgbwFillSpectrumPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxNodalOffsetPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxNodalOffsetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxNodalOffsetPlan-card';
var l = document.createElement('div');
l.className = 'icvfxNodalOffsetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxNodalOffsetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxNodalOffsetPlanPanel=function renderIcvfxNodalOffsetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxNodalOffsetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxNodalOffsetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxNodalOffsetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxNodalOffsetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxNodalOffsetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxDistortionMapPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxDistortionMapPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxDistortionMapPlan-card';
var l = document.createElement('div');
l.className = 'icvfxDistortionMapPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxDistortionMapPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxDistortionMapPlanPanel=function renderIcvfxDistortionMapPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxDistortionMapPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxDistortionMapPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxDistortionMapPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxDistortionMapPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxDistortionMapPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxBackgroundSlidePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxBackgroundSlidePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxBackgroundSlidePlan-card';
var l = document.createElement('div');
l.className = 'icvfxBackgroundSlidePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxBackgroundSlidePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxBackgroundSlidePlanPanel=function renderIcvfxBackgroundSlidePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxBackgroundSlidePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxBackgroundSlidePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxBackgroundSlidePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxBackgroundSlidePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxBackgroundSlidePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxWallBrightnessNitPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxWallBrightnessNitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxWallBrightnessNitPlan-card';
var l = document.createElement('div');
l.className = 'icvfxWallBrightnessNitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxWallBrightnessNitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxWallBrightnessNitPlanPanel=function renderIcvfxWallBrightnessNitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxWallBrightnessNitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxWallBrightnessNitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxWallBrightnessNitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxWallBrightnessNitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxWallBrightnessNitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxWallBlackLevelPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxWallBlackLevelPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxWallBlackLevelPlan-card';
var l = document.createElement('div');
l.className = 'icvfxWallBlackLevelPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxWallBlackLevelPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxWallBlackLevelPlanPanel=function renderIcvfxWallBlackLevelPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxWallBlackLevelPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxWallBlackLevelPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxWallBlackLevelPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxWallBlackLevelPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxWallBlackLevelPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxCeilingWallPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxCeilingWallPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxCeilingWallPlan-card';
var l = document.createElement('div');
l.className = 'icvfxCeilingWallPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxCeilingWallPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxCeilingWallPlanPanel=function renderIcvfxCeilingWallPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxCeilingWallPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxCeilingWallPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxCeilingWallPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxCeilingWallPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxCeilingWallPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxFloorReflectionPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxFloorReflectionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxFloorReflectionPlan-card';
var l = document.createElement('div');
l.className = 'icvfxFloorReflectionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxFloorReflectionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxFloorReflectionPlanPanel=function renderIcvfxFloorReflectionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxFloorReflectionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxFloorReflectionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxFloorReflectionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxFloorReflectionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxFloorReflectionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxPracticalLightMixPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxPracticalLightMixPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxPracticalLightMixPlan-card';
var l = document.createElement('div');
l.className = 'icvfxPracticalLightMixPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxPracticalLightMixPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxPracticalLightMixPlanPanel=function renderIcvfxPracticalLightMixPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxPracticalLightMixPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxPracticalLightMixPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxPracticalLightMixPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxPracticalLightMixPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxPracticalLightMixPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxEyeglassReflectionPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxEyeglassReflectionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxEyeglassReflectionPlan-card';
var l = document.createElement('div');
l.className = 'icvfxEyeglassReflectionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxEyeglassReflectionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxEyeglassReflectionPlanPanel=function renderIcvfxEyeglassReflectionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxEyeglassReflectionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxEyeglassReflectionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxEyeglassReflectionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxEyeglassReflectionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxEyeglassReflectionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxCarProcessShotPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxCarProcessShotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxCarProcessShotPlan-card';
var l = document.createElement('div');
l.className = 'icvfxCarProcessShotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxCarProcessShotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxCarProcessShotPlanPanel=function renderIcvfxCarProcessShotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxCarProcessShotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxCarProcessShotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxCarProcessShotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxCarProcessShotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxCarProcessShotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxWindowParallaxPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxWindowParallaxPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxWindowParallaxPlan-card';
var l = document.createElement('div');
l.className = 'icvfxWindowParallaxPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxWindowParallaxPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxWindowParallaxPlanPanel=function renderIcvfxWindowParallaxPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxWindowParallaxPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxWindowParallaxPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxWindowParallaxPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxWindowParallaxPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxWindowParallaxPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxSetExtensionSeamPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxSetExtensionSeamPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxSetExtensionSeamPlan-card';
var l = document.createElement('div');
l.className = 'icvfxSetExtensionSeamPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxSetExtensionSeamPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxSetExtensionSeamPlanPanel=function renderIcvfxSetExtensionSeamPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxSetExtensionSeamPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxSetExtensionSeamPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxSetExtensionSeamPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxSetExtensionSeamPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxSetExtensionSeamPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxHorizonLinePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxHorizonLinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxHorizonLinePlan-card';
var l = document.createElement('div');
l.className = 'icvfxHorizonLinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxHorizonLinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxHorizonLinePlanPanel=function renderIcvfxHorizonLinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxHorizonLinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxHorizonLinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxHorizonLinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxHorizonLinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxHorizonLinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxAtmosphereHazePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxAtmosphereHazePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxAtmosphereHazePlan-card';
var l = document.createElement('div');
l.className = 'icvfxAtmosphereHazePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxAtmosphereHazePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxAtmosphereHazePlanPanel=function renderIcvfxAtmosphereHazePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxAtmosphereHazePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxAtmosphereHazePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxAtmosphereHazePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxAtmosphereHazePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxAtmosphereHazePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxDayNightTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxDayNightTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxDayNightTransitionPlan-card';
var l = document.createElement('div');
l.className = 'icvfxDayNightTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxDayNightTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxDayNightTransitionPlanPanel=function renderIcvfxDayNightTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxDayNightTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxDayNightTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxDayNightTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxDayNightTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxDayNightTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxVirtualScoutPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxVirtualScoutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxVirtualScoutPlan-card';
var l = document.createElement('div');
l.className = 'icvfxVirtualScoutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxVirtualScoutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxVirtualScoutPlanPanel=function renderIcvfxVirtualScoutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxVirtualScoutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxVirtualScoutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxVirtualScoutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxVirtualScoutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxVirtualScoutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxCameraBlockingPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxCameraBlockingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxCameraBlockingPlan-card';
var l = document.createElement('div');
l.className = 'icvfxCameraBlockingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxCameraBlockingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxCameraBlockingPlanPanel=function renderIcvfxCameraBlockingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxCameraBlockingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxCameraBlockingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxCameraBlockingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxCameraBlockingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxCameraBlockingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxActorEyelinePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxActorEyelinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxActorEyelinePlan-card';
var l = document.createElement('div');
l.className = 'icvfxActorEyelinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxActorEyelinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxActorEyelinePlanPanel=function renderIcvfxActorEyelinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxActorEyelinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxActorEyelinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxActorEyelinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxActorEyelinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxActorEyelinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxShadowDirectionPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxShadowDirectionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxShadowDirectionPlan-card';
var l = document.createElement('div');
l.className = 'icvfxShadowDirectionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxShadowDirectionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxShadowDirectionPlanPanel=function renderIcvfxShadowDirectionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxShadowDirectionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxShadowDirectionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxShadowDirectionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxShadowDirectionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxShadowDirectionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxContactShadowPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxContactShadowPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxContactShadowPlan-card';
var l = document.createElement('div');
l.className = 'icvfxContactShadowPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxContactShadowPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxContactShadowPlanPanel=function renderIcvfxContactShadowPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxContactShadowPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxContactShadowPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxContactShadowPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxContactShadowPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxContactShadowPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxReflectionProbePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxReflectionProbePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxReflectionProbePlan-card';
var l = document.createElement('div');
l.className = 'icvfxReflectionProbePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxReflectionProbePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxReflectionProbePlanPanel=function renderIcvfxReflectionProbePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxReflectionProbePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxReflectionProbePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxReflectionProbePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxReflectionProbePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxReflectionProbePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxRenderResolutionPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxRenderResolutionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxRenderResolutionPlan-card';
var l = document.createElement('div');
l.className = 'icvfxRenderResolutionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxRenderResolutionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxRenderResolutionPlanPanel=function renderIcvfxRenderResolutionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxRenderResolutionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxRenderResolutionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxRenderResolutionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxRenderResolutionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxRenderResolutionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxFrameRateLockPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxFrameRateLockPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxFrameRateLockPlan-card';
var l = document.createElement('div');
l.className = 'icvfxFrameRateLockPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxFrameRateLockPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxFrameRateLockPlanPanel=function renderIcvfxFrameRateLockPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxFrameRateLockPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxFrameRateLockPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxFrameRateLockPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxFrameRateLockPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxFrameRateLockPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxFailoverNodePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxFailoverNodePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxFailoverNodePlan-card';
var l = document.createElement('div');
l.className = 'icvfxFailoverNodePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxFailoverNodePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxFailoverNodePlanPanel=function renderIcvfxFailoverNodePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxFailoverNodePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxFailoverNodePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxFailoverNodePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxFailoverNodePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxFailoverNodePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxCalibrationDriftPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxCalibrationDriftPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxCalibrationDriftPlan-card';
var l = document.createElement('div');
l.className = 'icvfxCalibrationDriftPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxCalibrationDriftPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxCalibrationDriftPlanPanel=function renderIcvfxCalibrationDriftPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxCalibrationDriftPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxCalibrationDriftPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxCalibrationDriftPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxCalibrationDriftPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxCalibrationDriftPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxWallSeamCalibrationPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxWallSeamCalibrationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxWallSeamCalibrationPlan-card';
var l = document.createElement('div');
l.className = 'icvfxWallSeamCalibrationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxWallSeamCalibrationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxWallSeamCalibrationPlanPanel=function renderIcvfxWallSeamCalibrationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxWallSeamCalibrationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxWallSeamCalibrationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxWallSeamCalibrationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxWallSeamCalibrationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxWallSeamCalibrationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxColorUniformityPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxColorUniformityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxColorUniformityPlan-card';
var l = document.createElement('div');
l.className = 'icvfxColorUniformityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxColorUniformityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxColorUniformityPlanPanel=function renderIcvfxColorUniformityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxColorUniformityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxColorUniformityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxColorUniformityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxColorUniformityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxColorUniformityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxBrightnessUniformityPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxBrightnessUniformityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxBrightnessUniformityPlan-card';
var l = document.createElement('div');
l.className = 'icvfxBrightnessUniformityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxBrightnessUniformityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxBrightnessUniformityPlanPanel=function renderIcvfxBrightnessUniformityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxBrightnessUniformityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxBrightnessUniformityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxBrightnessUniformityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxBrightnessUniformityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxBrightnessUniformityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxPrevisShotListPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxPrevisShotListPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxPrevisShotListPlan-card';
var l = document.createElement('div');
l.className = 'icvfxPrevisShotListPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxPrevisShotListPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxPrevisShotListPlanPanel=function renderIcvfxPrevisShotListPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxPrevisShotListPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxPrevisShotListPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxPrevisShotListPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxPrevisShotListPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxPrevisShotListPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxSimulationInjectPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxSimulationInjectPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxSimulationInjectPlan-card';
var l = document.createElement('div');
l.className = 'icvfxSimulationInjectPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxSimulationInjectPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxSimulationInjectPlanPanel=function renderIcvfxSimulationInjectPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxSimulationInjectPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxSimulationInjectPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxSimulationInjectPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxSimulationInjectPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxSimulationInjectPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxAcceptanceReportPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxAcceptanceReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxAcceptanceReportPlan-card';
var l = document.createElement('div');
l.className = 'icvfxAcceptanceReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxAcceptanceReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxAcceptanceReportPlanPanel=function renderIcvfxAcceptanceReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxAcceptanceReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxAcceptanceReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxAcceptanceReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxAcceptanceReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxAcceptanceReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxNoHardwareBoundaryPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxNoHardwareBoundaryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxNoHardwareBoundaryPlan-card';
var l = document.createElement('div');
l.className = 'icvfxNoHardwareBoundaryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxNoHardwareBoundaryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxNoHardwareBoundaryPlanPanel=function renderIcvfxNoHardwareBoundaryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxNoHardwareBoundaryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxNoHardwareBoundaryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxNoHardwareBoundaryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxNoHardwareBoundaryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxNoHardwareBoundaryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxPlasticLookCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxPlasticLookCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxPlasticLookCheckPlan-card';
var l = document.createElement('div');
l.className = 'icvfxPlasticLookCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxPlasticLookCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxPlasticLookCheckPlanPanel=function renderIcvfxPlasticLookCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxPlasticLookCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxPlasticLookCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxPlasticLookCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxPlasticLookCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxPlasticLookCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxWallContentScalePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxWallContentScalePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxWallContentScalePlan-card';
var l = document.createElement('div');
l.className = 'icvfxWallContentScalePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxWallContentScalePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxWallContentScalePlanPanel=function renderIcvfxWallContentScalePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxWallContentScalePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxWallContentScalePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxWallContentScalePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxWallContentScalePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxWallContentScalePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxCameraHeightMatchPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxCameraHeightMatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxCameraHeightMatchPlan-card';
var l = document.createElement('div');
l.className = 'icvfxCameraHeightMatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxCameraHeightMatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxCameraHeightMatchPlanPanel=function renderIcvfxCameraHeightMatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxCameraHeightMatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxCameraHeightMatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxCameraHeightMatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxCameraHeightMatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxCameraHeightMatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxLightWrapEdgePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxLightWrapEdgePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxLightWrapEdgePlan-card';
var l = document.createElement('div');
l.className = 'icvfxLightWrapEdgePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxLightWrapEdgePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxLightWrapEdgePlanPanel=function renderIcvfxLightWrapEdgePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxLightWrapEdgePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxLightWrapEdgePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxLightWrapEdgePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxLightWrapEdgePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxLightWrapEdgePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxDepthLayerOrderPlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxDepthLayerOrderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxDepthLayerOrderPlan-card';
var l = document.createElement('div');
l.className = 'icvfxDepthLayerOrderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxDepthLayerOrderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxDepthLayerOrderPlanPanel=function renderIcvfxDepthLayerOrderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxDepthLayerOrderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxDepthLayerOrderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxDepthLayerOrderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxDepthLayerOrderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxDepthLayerOrderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'icvfxFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxFinalComparePlanPanel=function renderIcvfxFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("icvfxMvFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('icvfxMvFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'icvfxMvFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'icvfxMvFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'icvfxMvFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIcvfxMvFinalComparePlanPanel=function renderIcvfxMvFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('icvfxMvFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('icvfxMvFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('icvfxMvFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'icvfxMvFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'icvfxMvFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidFirstLastFramePlanPanel", function(){
(function(){
var panel = document.getElementById('genvidFirstLastFramePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidFirstLastFramePlan-card';
var l = document.createElement('div');
l.className = 'genvidFirstLastFramePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidFirstLastFramePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidFirstLastFramePlanPanel=function renderGenvidFirstLastFramePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidFirstLastFramePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidFirstLastFramePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidFirstLastFramePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidFirstLastFramePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidFirstLastFramePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidMotionBrushPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidMotionBrushPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidMotionBrushPlan-card';
var l = document.createElement('div');
l.className = 'genvidMotionBrushPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidMotionBrushPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidMotionBrushPlanPanel=function renderGenvidMotionBrushPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidMotionBrushPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidMotionBrushPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidMotionBrushPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidMotionBrushPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidMotionBrushPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidCameraPathPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidCameraPathPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidCameraPathPlan-card';
var l = document.createElement('div');
l.className = 'genvidCameraPathPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidCameraPathPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidCameraPathPlanPanel=function renderGenvidCameraPathPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidCameraPathPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidCameraPathPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidCameraPathPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidCameraPathPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidCameraPathPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidCharacterConsistencyPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidCharacterConsistencyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidCharacterConsistencyPlan-card';
var l = document.createElement('div');
l.className = 'genvidCharacterConsistencyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidCharacterConsistencyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidCharacterConsistencyPlanPanel=function renderGenvidCharacterConsistencyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidCharacterConsistencyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidCharacterConsistencyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidCharacterConsistencyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidCharacterConsistencyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidCharacterConsistencyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidSeedReproPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidSeedReproPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidSeedReproPlan-card';
var l = document.createElement('div');
l.className = 'genvidSeedReproPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidSeedReproPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidSeedReproPlanPanel=function renderGenvidSeedReproPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidSeedReproPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidSeedReproPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidSeedReproPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidSeedReproPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidSeedReproPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidNegativePromptPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidNegativePromptPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidNegativePromptPlan-card';
var l = document.createElement('div');
l.className = 'genvidNegativePromptPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidNegativePromptPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidNegativePromptPlanPanel=function renderGenvidNegativePromptPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidNegativePromptPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidNegativePromptPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidNegativePromptPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidNegativePromptPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidNegativePromptPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidDurationSegmentPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidDurationSegmentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidDurationSegmentPlan-card';
var l = document.createElement('div');
l.className = 'genvidDurationSegmentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidDurationSegmentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidDurationSegmentPlanPanel=function renderGenvidDurationSegmentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidDurationSegmentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidDurationSegmentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidDurationSegmentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidDurationSegmentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidDurationSegmentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidReferenceStrengthPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidReferenceStrengthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidReferenceStrengthPlan-card';
var l = document.createElement('div');
l.className = 'genvidReferenceStrengthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidReferenceStrengthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidReferenceStrengthPlanPanel=function renderGenvidReferenceStrengthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidReferenceStrengthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidReferenceStrengthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidReferenceStrengthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidReferenceStrengthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidReferenceStrengthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidStyleLockPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidStyleLockPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidStyleLockPlan-card';
var l = document.createElement('div');
l.className = 'genvidStyleLockPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidStyleLockPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidStyleLockPlanPanel=function renderGenvidStyleLockPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidStyleLockPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidStyleLockPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidStyleLockPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidStyleLockPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidStyleLockPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidMotionAmplitudePlanPanel", function(){
(function(){
var panel = document.getElementById('genvidMotionAmplitudePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidMotionAmplitudePlan-card';
var l = document.createElement('div');
l.className = 'genvidMotionAmplitudePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidMotionAmplitudePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidMotionAmplitudePlanPanel=function renderGenvidMotionAmplitudePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidMotionAmplitudePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidMotionAmplitudePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidMotionAmplitudePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidMotionAmplitudePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidMotionAmplitudePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidLipsyncAlignPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidLipsyncAlignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidLipsyncAlignPlan-card';
var l = document.createElement('div');
l.className = 'genvidLipsyncAlignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidLipsyncAlignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidLipsyncAlignPlanPanel=function renderGenvidLipsyncAlignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidLipsyncAlignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidLipsyncAlignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidLipsyncAlignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidLipsyncAlignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidLipsyncAlignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidTransitionFramePlanPanel", function(){
(function(){
var panel = document.getElementById('genvidTransitionFramePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidTransitionFramePlan-card';
var l = document.createElement('div');
l.className = 'genvidTransitionFramePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidTransitionFramePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidTransitionFramePlanPanel=function renderGenvidTransitionFramePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidTransitionFramePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidTransitionFramePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidTransitionFramePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidTransitionFramePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidTransitionFramePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidBatchSelectPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidBatchSelectPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidBatchSelectPlan-card';
var l = document.createElement('div');
l.className = 'genvidBatchSelectPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidBatchSelectPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidBatchSelectPlanPanel=function renderGenvidBatchSelectPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidBatchSelectPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidBatchSelectPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidBatchSelectPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidBatchSelectPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidBatchSelectPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidCostBudgetPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidCostBudgetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidCostBudgetPlan-card';
var l = document.createElement('div');
l.className = 'genvidCostBudgetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidCostBudgetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidCostBudgetPlanPanel=function renderGenvidCostBudgetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidCostBudgetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidCostBudgetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidCostBudgetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidCostBudgetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidCostBudgetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidRetryFailurePlanPanel", function(){
(function(){
var panel = document.getElementById('genvidRetryFailurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidRetryFailurePlan-card';
var l = document.createElement('div');
l.className = 'genvidRetryFailurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidRetryFailurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidRetryFailurePlanPanel=function renderGenvidRetryFailurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidRetryFailurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidRetryFailurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidRetryFailurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidRetryFailurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidRetryFailurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidWatermarkMarkPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidWatermarkMarkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidWatermarkMarkPlan-card';
var l = document.createElement('div');
l.className = 'genvidWatermarkMarkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidWatermarkMarkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidWatermarkMarkPlanPanel=function renderGenvidWatermarkMarkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidWatermarkMarkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidWatermarkMarkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidWatermarkMarkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidWatermarkMarkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidWatermarkMarkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidResolutionTierPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidResolutionTierPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidResolutionTierPlan-card';
var l = document.createElement('div');
l.className = 'genvidResolutionTierPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidResolutionTierPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidResolutionTierPlanPanel=function renderGenvidResolutionTierPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidResolutionTierPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidResolutionTierPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidResolutionTierPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidResolutionTierPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidResolutionTierPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidFpsTierPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidFpsTierPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidFpsTierPlan-card';
var l = document.createElement('div');
l.className = 'genvidFpsTierPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidFpsTierPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidFpsTierPlanPanel=function renderGenvidFpsTierPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidFpsTierPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidFpsTierPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidFpsTierPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidFpsTierPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidFpsTierPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidAspectRatioPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidAspectRatioPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidAspectRatioPlan-card';
var l = document.createElement('div');
l.className = 'genvidAspectRatioPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidAspectRatioPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidAspectRatioPlanPanel=function renderGenvidAspectRatioPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidAspectRatioPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidAspectRatioPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidAspectRatioPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidAspectRatioPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidAspectRatioPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidPromptVersionPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidPromptVersionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidPromptVersionPlan-card';
var l = document.createElement('div');
l.className = 'genvidPromptVersionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidPromptVersionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidPromptVersionPlanPanel=function renderGenvidPromptVersionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidPromptVersionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidPromptVersionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidPromptVersionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidPromptVersionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidPromptVersionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidFaceStabilityPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidFaceStabilityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidFaceStabilityPlan-card';
var l = document.createElement('div');
l.className = 'genvidFaceStabilityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidFaceStabilityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidFaceStabilityPlanPanel=function renderGenvidFaceStabilityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidFaceStabilityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidFaceStabilityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidFaceStabilityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidFaceStabilityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidFaceStabilityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidHandAnatomyPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidHandAnatomyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidHandAnatomyPlan-card';
var l = document.createElement('div');
l.className = 'genvidHandAnatomyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidHandAnatomyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidHandAnatomyPlanPanel=function renderGenvidHandAnatomyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidHandAnatomyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidHandAnatomyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidHandAnatomyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidHandAnatomyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidHandAnatomyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidPhysicsPlausibilityPlanPanel", function(){
(function(){
var panel = document.getElementById('genvidPhysicsPlausibilityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidPhysicsPlausibilityPlan-card';
var l = document.createElement('div');
l.className = 'genvidPhysicsPlausibilityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidPhysicsPlausibilityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidPhysicsPlausibilityPlanPanel=function renderGenvidPhysicsPlausibilityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidPhysicsPlausibilityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidPhysicsPlausibilityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidPhysicsPlausibilityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidPhysicsPlausibilityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidPhysicsPlausibilityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("genvidDirectorComparePlanPanel", function(){
(function(){
var panel = document.getElementById('genvidDirectorComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'genvidDirectorComparePlan-card';
var l = document.createElement('div');
l.className = 'genvidDirectorComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'genvidDirectorComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGenvidDirectorComparePlanPanel=function renderGenvidDirectorComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('genvidDirectorComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('genvidDirectorComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('genvidDirectorComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'genvidDirectorComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'genvidDirectorComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberFaceTrackLatencyPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberFaceTrackLatencyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberFaceTrackLatencyPlan-card';
var l = document.createElement('div');
l.className = 'vtuberFaceTrackLatencyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberFaceTrackLatencyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberFaceTrackLatencyPlanPanel=function renderVtuberFaceTrackLatencyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberFaceTrackLatencyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberFaceTrackLatencyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberFaceTrackLatencyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberFaceTrackLatencyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberFaceTrackLatencyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberLipsyncLivePlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberLipsyncLivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberLipsyncLivePlan-card';
var l = document.createElement('div');
l.className = 'vtuberLipsyncLivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberLipsyncLivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberLipsyncLivePlanPanel=function renderVtuberLipsyncLivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberLipsyncLivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberLipsyncLivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberLipsyncLivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberLipsyncLivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberLipsyncLivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberGestureRecognitionPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberGestureRecognitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberGestureRecognitionPlan-card';
var l = document.createElement('div');
l.className = 'vtuberGestureRecognitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberGestureRecognitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberGestureRecognitionPlanPanel=function renderVtuberGestureRecognitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberGestureRecognitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberGestureRecognitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberGestureRecognitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberGestureRecognitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberGestureRecognitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberClothPhysicsLivePlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberClothPhysicsLivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberClothPhysicsLivePlan-card';
var l = document.createElement('div');
l.className = 'vtuberClothPhysicsLivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberClothPhysicsLivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberClothPhysicsLivePlanPanel=function renderVtuberClothPhysicsLivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberClothPhysicsLivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberClothPhysicsLivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberClothPhysicsLivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberClothPhysicsLivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberClothPhysicsLivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberSceneSwitchPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberSceneSwitchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberSceneSwitchPlan-card';
var l = document.createElement('div');
l.className = 'vtuberSceneSwitchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberSceneSwitchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberSceneSwitchPlanPanel=function renderVtuberSceneSwitchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberSceneSwitchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberSceneSwitchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberSceneSwitchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberSceneSwitchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberSceneSwitchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberDanmakuInteractionPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberDanmakuInteractionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberDanmakuInteractionPlan-card';
var l = document.createElement('div');
l.className = 'vtuberDanmakuInteractionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberDanmakuInteractionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberDanmakuInteractionPlanPanel=function renderVtuberDanmakuInteractionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberDanmakuInteractionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberDanmakuInteractionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberDanmakuInteractionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberDanmakuInteractionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberDanmakuInteractionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberGiftTriggerPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberGiftTriggerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberGiftTriggerPlan-card';
var l = document.createElement('div');
l.className = 'vtuberGiftTriggerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberGiftTriggerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberGiftTriggerPlanPanel=function renderVtuberGiftTriggerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberGiftTriggerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberGiftTriggerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberGiftTriggerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberGiftTriggerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberGiftTriggerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberStreamLatencyPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberStreamLatencyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberStreamLatencyPlan-card';
var l = document.createElement('div');
l.className = 'vtuberStreamLatencyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberStreamLatencyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberStreamLatencyPlanPanel=function renderVtuberStreamLatencyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberStreamLatencyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberStreamLatencyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberStreamLatencyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberStreamLatencyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberStreamLatencyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberBitrateLadderPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberBitrateLadderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberBitrateLadderPlan-card';
var l = document.createElement('div');
l.className = 'vtuberBitrateLadderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberBitrateLadderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberBitrateLadderPlanPanel=function renderVtuberBitrateLadderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberBitrateLadderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberBitrateLadderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberBitrateLadderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberBitrateLadderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberBitrateLadderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberReplayClipPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberReplayClipPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberReplayClipPlan-card';
var l = document.createElement('div');
l.className = 'vtuberReplayClipPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberReplayClipPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberReplayClipPlanPanel=function renderVtuberReplayClipPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberReplayClipPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberReplayClipPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberReplayClipPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberReplayClipPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberReplayClipPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberMusicRightsPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberMusicRightsPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberMusicRightsPlan-card';
var l = document.createElement('div');
l.className = 'vtuberMusicRightsPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberMusicRightsPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberMusicRightsPlanPanel=function renderVtuberMusicRightsPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberMusicRightsPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberMusicRightsPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberMusicRightsPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberMusicRightsPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberMusicRightsPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberPersonaConsistencyPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberPersonaConsistencyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberPersonaConsistencyPlan-card';
var l = document.createElement('div');
l.className = 'vtuberPersonaConsistencyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberPersonaConsistencyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberPersonaConsistencyPlanPanel=function renderVtuberPersonaConsistencyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberPersonaConsistencyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberPersonaConsistencyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberPersonaConsistencyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberPersonaConsistencyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberPersonaConsistencyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberScheduleFatiguePlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberScheduleFatiguePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberScheduleFatiguePlan-card';
var l = document.createElement('div');
l.className = 'vtuberScheduleFatiguePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberScheduleFatiguePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberScheduleFatiguePlanPanel=function renderVtuberScheduleFatiguePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberScheduleFatiguePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberScheduleFatiguePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberScheduleFatiguePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberScheduleFatiguePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberScheduleFatiguePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberIncidentPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberIncidentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberIncidentPlan-card';
var l = document.createElement('div');
l.className = 'vtuberIncidentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberIncidentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberIncidentPlanPanel=function renderVtuberIncidentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberIncidentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberIncidentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberIncidentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberIncidentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberIncidentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberAvatarRigPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberAvatarRigPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberAvatarRigPlan-card';
var l = document.createElement('div');
l.className = 'vtuberAvatarRigPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberAvatarRigPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberAvatarRigPlanPanel=function renderVtuberAvatarRigPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberAvatarRigPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberAvatarRigPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberAvatarRigPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberAvatarRigPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberAvatarRigPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberExpressionRangePlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberExpressionRangePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberExpressionRangePlan-card';
var l = document.createElement('div');
l.className = 'vtuberExpressionRangePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberExpressionRangePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberExpressionRangePlanPanel=function renderVtuberExpressionRangePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberExpressionRangePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberExpressionRangePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberExpressionRangePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberExpressionRangePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberExpressionRangePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberEyeTrackingPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberEyeTrackingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberEyeTrackingPlan-card';
var l = document.createElement('div');
l.className = 'vtuberEyeTrackingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberEyeTrackingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberEyeTrackingPlanPanel=function renderVtuberEyeTrackingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberEyeTrackingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberEyeTrackingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberEyeTrackingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberEyeTrackingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberEyeTrackingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberVoiceChangerPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberVoiceChangerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberVoiceChangerPlan-card';
var l = document.createElement('div');
l.className = 'vtuberVoiceChangerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberVoiceChangerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberVoiceChangerPlanPanel=function renderVtuberVoiceChangerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberVoiceChangerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberVoiceChangerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberVoiceChangerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberVoiceChangerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberVoiceChangerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberVirtualCameraPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberVirtualCameraPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberVirtualCameraPlan-card';
var l = document.createElement('div');
l.className = 'vtuberVirtualCameraPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberVirtualCameraPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberVirtualCameraPlanPanel=function renderVtuberVirtualCameraPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberVirtualCameraPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberVirtualCameraPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberVirtualCameraPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberVirtualCameraPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberVirtualCameraPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberLightingLivePlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberLightingLivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberLightingLivePlan-card';
var l = document.createElement('div');
l.className = 'vtuberLightingLivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberLightingLivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberLightingLivePlanPanel=function renderVtuberLightingLivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberLightingLivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberLightingLivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberLightingLivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberLightingLivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberLightingLivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberAudienceRetentionPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberAudienceRetentionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberAudienceRetentionPlan-card';
var l = document.createElement('div');
l.className = 'vtuberAudienceRetentionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberAudienceRetentionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberAudienceRetentionPlanPanel=function renderVtuberAudienceRetentionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberAudienceRetentionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberAudienceRetentionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberAudienceRetentionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberAudienceRetentionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberAudienceRetentionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberClipDistributionPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberClipDistributionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberClipDistributionPlan-card';
var l = document.createElement('div');
l.className = 'vtuberClipDistributionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberClipDistributionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberClipDistributionPlanPanel=function renderVtuberClipDistributionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberClipDistributionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberClipDistributionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberClipDistributionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberClipDistributionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberClipDistributionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberSafetyModerationPlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberSafetyModerationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberSafetyModerationPlan-card';
var l = document.createElement('div');
l.className = 'vtuberSafetyModerationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberSafetyModerationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberSafetyModerationPlanPanel=function renderVtuberSafetyModerationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberSafetyModerationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberSafetyModerationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberSafetyModerationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberSafetyModerationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberSafetyModerationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vtuberLiveComparePlanPanel", function(){
(function(){
var panel = document.getElementById('vtuberLiveComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vtuberLiveComparePlan-card';
var l = document.createElement('div');
l.className = 'vtuberLiveComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vtuberLiveComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVtuberLiveComparePlanPanel=function renderVtuberLiveComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vtuberLiveComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vtuberLiveComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vtuberLiveComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vtuberLiveComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vtuberLiveComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelConsistencyPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelConsistencyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelConsistencyPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelConsistencyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelConsistencyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelConsistencyPlanPanel=function renderWorldmodelConsistencyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelConsistencyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelConsistencyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelConsistencyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelConsistencyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelConsistencyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelLongMemoryPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelLongMemoryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelLongMemoryPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelLongMemoryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelLongMemoryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelLongMemoryPlanPanel=function renderWorldmodelLongMemoryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelLongMemoryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelLongMemoryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelLongMemoryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelLongMemoryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelLongMemoryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelPhysicsPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelPhysicsPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelPhysicsPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelPhysicsPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelPhysicsPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelPhysicsPlanPanel=function renderWorldmodelPhysicsPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelPhysicsPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelPhysicsPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelPhysicsPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelPhysicsPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelPhysicsPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelInteractionLatencyPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelInteractionLatencyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelInteractionLatencyPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelInteractionLatencyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelInteractionLatencyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelInteractionLatencyPlanPanel=function renderWorldmodelInteractionLatencyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelInteractionLatencyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelInteractionLatencyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelInteractionLatencyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelInteractionLatencyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelInteractionLatencyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelViewGeneralizationPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelViewGeneralizationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelViewGeneralizationPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelViewGeneralizationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelViewGeneralizationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelViewGeneralizationPlanPanel=function renderWorldmodelViewGeneralizationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelViewGeneralizationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelViewGeneralizationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelViewGeneralizationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelViewGeneralizationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelViewGeneralizationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelObjectPermanencePlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelObjectPermanencePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelObjectPermanencePlan-card';
var l = document.createElement('div');
l.className = 'worldmodelObjectPermanencePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelObjectPermanencePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelObjectPermanencePlanPanel=function renderWorldmodelObjectPermanencePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelObjectPermanencePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelObjectPermanencePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelObjectPermanencePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelObjectPermanencePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelObjectPermanencePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelLightingConsistencyPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelLightingConsistencyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelLightingConsistencyPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelLightingConsistencyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelLightingConsistencyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelLightingConsistencyPlanPanel=function renderWorldmodelLightingConsistencyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelLightingConsistencyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelLightingConsistencyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelLightingConsistencyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelLightingConsistencyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelLightingConsistencyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelNavigationPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelNavigationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelNavigationPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelNavigationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelNavigationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelNavigationPlanPanel=function renderWorldmodelNavigationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelNavigationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelNavigationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelNavigationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelNavigationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelNavigationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelMultiAgentPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelMultiAgentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelMultiAgentPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelMultiAgentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelMultiAgentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelMultiAgentPlanPanel=function renderWorldmodelMultiAgentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelMultiAgentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelMultiAgentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelMultiAgentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelMultiAgentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelMultiAgentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelBenchmarkPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelBenchmarkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelBenchmarkPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelBenchmarkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelBenchmarkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelBenchmarkPlanPanel=function renderWorldmodelBenchmarkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelBenchmarkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelBenchmarkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelBenchmarkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelBenchmarkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelBenchmarkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelDataPipelinePlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelDataPipelinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelDataPipelinePlan-card';
var l = document.createElement('div');
l.className = 'worldmodelDataPipelinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelDataPipelinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelDataPipelinePlanPanel=function renderWorldmodelDataPipelinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelDataPipelinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelDataPipelinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelDataPipelinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelDataPipelinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelDataPipelinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelSafetyBoundaryPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelSafetyBoundaryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelSafetyBoundaryPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelSafetyBoundaryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelSafetyBoundaryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelSafetyBoundaryPlanPanel=function renderWorldmodelSafetyBoundaryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelSafetyBoundaryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelSafetyBoundaryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelSafetyBoundaryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelSafetyBoundaryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelSafetyBoundaryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelActionSpacePlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelActionSpacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelActionSpacePlan-card';
var l = document.createElement('div');
l.className = 'worldmodelActionSpacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelActionSpacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelActionSpacePlanPanel=function renderWorldmodelActionSpacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelActionSpacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelActionSpacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelActionSpacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelActionSpacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelActionSpacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelStateCompressionPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelStateCompressionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelStateCompressionPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelStateCompressionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelStateCompressionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelStateCompressionPlanPanel=function renderWorldmodelStateCompressionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelStateCompressionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelStateCompressionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelStateCompressionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelStateCompressionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelStateCompressionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelRolloutLengthPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelRolloutLengthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelRolloutLengthPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelRolloutLengthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelRolloutLengthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelRolloutLengthPlanPanel=function renderWorldmodelRolloutLengthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelRolloutLengthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelRolloutLengthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelRolloutLengthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelRolloutLengthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelRolloutLengthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelCounterfactualPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelCounterfactualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelCounterfactualPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelCounterfactualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelCounterfactualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelCounterfactualPlanPanel=function renderWorldmodelCounterfactualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelCounterfactualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelCounterfactualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelCounterfactualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelCounterfactualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelCounterfactualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelRewardShapingPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelRewardShapingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelRewardShapingPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelRewardShapingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelRewardShapingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelRewardShapingPlanPanel=function renderWorldmodelRewardShapingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelRewardShapingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelRewardShapingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelRewardShapingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelRewardShapingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelRewardShapingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelSimToRealPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelSimToRealPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelSimToRealPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelSimToRealPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelSimToRealPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelSimToRealPlanPanel=function renderWorldmodelSimToRealPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelSimToRealPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelSimToRealPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelSimToRealPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelSimToRealPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelSimToRealPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelRenderFidelityPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelRenderFidelityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelRenderFidelityPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelRenderFidelityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelRenderFidelityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelRenderFidelityPlanPanel=function renderWorldmodelRenderFidelityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelRenderFidelityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelRenderFidelityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelRenderFidelityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelRenderFidelityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelRenderFidelityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelTemporalCoherencePlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelTemporalCoherencePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelTemporalCoherencePlan-card';
var l = document.createElement('div');
l.className = 'worldmodelTemporalCoherencePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelTemporalCoherencePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelTemporalCoherencePlanPanel=function renderWorldmodelTemporalCoherencePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelTemporalCoherencePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelTemporalCoherencePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelTemporalCoherencePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelTemporalCoherencePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelTemporalCoherencePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelIdentityPersistencePlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelIdentityPersistencePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelIdentityPersistencePlan-card';
var l = document.createElement('div');
l.className = 'worldmodelIdentityPersistencePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelIdentityPersistencePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelIdentityPersistencePlanPanel=function renderWorldmodelIdentityPersistencePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelIdentityPersistencePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelIdentityPersistencePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelIdentityPersistencePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelIdentityPersistencePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelIdentityPersistencePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelWeatherSystemPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelWeatherSystemPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelWeatherSystemPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelWeatherSystemPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelWeatherSystemPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelWeatherSystemPlanPanel=function renderWorldmodelWeatherSystemPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelWeatherSystemPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelWeatherSystemPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelWeatherSystemPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelWeatherSystemPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelWeatherSystemPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelEconomySimPlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelEconomySimPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelEconomySimPlan-card';
var l = document.createElement('div');
l.className = 'worldmodelEconomySimPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelEconomySimPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelEconomySimPlanPanel=function renderWorldmodelEconomySimPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelEconomySimPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelEconomySimPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelEconomySimPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelEconomySimPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelEconomySimPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("worldmodelFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('worldmodelFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'worldmodelFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'worldmodelFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'worldmodelFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorldmodelFinalComparePlanPanel=function renderWorldmodelFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('worldmodelFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('worldmodelFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('worldmodelFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'worldmodelFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'worldmodelFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioBinauralRenderPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioBinauralRenderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioBinauralRenderPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioBinauralRenderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioBinauralRenderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioBinauralRenderPlanPanel=function renderSpatialaudioBinauralRenderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioBinauralRenderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioBinauralRenderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioBinauralRenderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioBinauralRenderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioBinauralRenderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioHrtfPersonalPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioHrtfPersonalPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioHrtfPersonalPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioHrtfPersonalPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioHrtfPersonalPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioHrtfPersonalPlanPanel=function renderSpatialaudioHrtfPersonalPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioHrtfPersonalPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioHrtfPersonalPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioHrtfPersonalPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioHrtfPersonalPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioHrtfPersonalPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioObjectAudioPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioObjectAudioPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioObjectAudioPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioObjectAudioPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioObjectAudioPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioObjectAudioPlanPanel=function renderSpatialaudioObjectAudioPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioObjectAudioPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioObjectAudioPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioObjectAudioPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioObjectAudioPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioObjectAudioPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioSoundBedPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioSoundBedPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioSoundBedPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioSoundBedPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioSoundBedPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioSoundBedPlanPanel=function renderSpatialaudioSoundBedPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioSoundBedPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioSoundBedPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioSoundBedPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioSoundBedPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioSoundBedPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioReverbMatchPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioReverbMatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioReverbMatchPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioReverbMatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioReverbMatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioReverbMatchPlanPanel=function renderSpatialaudioReverbMatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioReverbMatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioReverbMatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioReverbMatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioReverbMatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioReverbMatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioDistanceAttenuationPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioDistanceAttenuationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioDistanceAttenuationPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioDistanceAttenuationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioDistanceAttenuationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioDistanceAttenuationPlanPanel=function renderSpatialaudioDistanceAttenuationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioDistanceAttenuationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioDistanceAttenuationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioDistanceAttenuationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioDistanceAttenuationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioDistanceAttenuationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioOcclusionDiffractionPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioOcclusionDiffractionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioOcclusionDiffractionPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioOcclusionDiffractionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioOcclusionDiffractionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioOcclusionDiffractionPlanPanel=function renderSpatialaudioOcclusionDiffractionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioOcclusionDiffractionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioOcclusionDiffractionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioOcclusionDiffractionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioOcclusionDiffractionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioOcclusionDiffractionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioDopplerShiftPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioDopplerShiftPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioDopplerShiftPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioDopplerShiftPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioDopplerShiftPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioDopplerShiftPlanPanel=function renderSpatialaudioDopplerShiftPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioDopplerShiftPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioDopplerShiftPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioDopplerShiftPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioDopplerShiftPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioDopplerShiftPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioPanTrajectoryPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioPanTrajectoryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioPanTrajectoryPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioPanTrajectoryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioPanTrajectoryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioPanTrajectoryPlanPanel=function renderSpatialaudioPanTrajectoryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioPanTrajectoryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioPanTrajectoryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioPanTrajectoryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioPanTrajectoryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioPanTrajectoryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioLoudnessSpacePlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioLoudnessSpacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioLoudnessSpacePlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioLoudnessSpacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioLoudnessSpacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioLoudnessSpacePlanPanel=function renderSpatialaudioLoudnessSpacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioLoudnessSpacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioLoudnessSpacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioLoudnessSpacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioLoudnessSpacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioLoudnessSpacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioHeadphoneCalibPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioHeadphoneCalibPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioHeadphoneCalibPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioHeadphoneCalibPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioHeadphoneCalibPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioHeadphoneCalibPlanPanel=function renderSpatialaudioHeadphoneCalibPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioHeadphoneCalibPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioHeadphoneCalibPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioHeadphoneCalibPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioHeadphoneCalibPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioHeadphoneCalibPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioSpeakerArrayPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioSpeakerArrayPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioSpeakerArrayPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioSpeakerArrayPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioSpeakerArrayPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioSpeakerArrayPlanPanel=function renderSpatialaudioSpeakerArrayPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioSpeakerArrayPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioSpeakerArrayPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioSpeakerArrayPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioSpeakerArrayPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioSpeakerArrayPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioWavefieldSynthesisPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioWavefieldSynthesisPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioWavefieldSynthesisPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioWavefieldSynthesisPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioWavefieldSynthesisPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioWavefieldSynthesisPlanPanel=function renderSpatialaudioWavefieldSynthesisPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioWavefieldSynthesisPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioWavefieldSynthesisPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioWavefieldSynthesisPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioWavefieldSynthesisPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioWavefieldSynthesisPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioAmbisonicsOrderPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioAmbisonicsOrderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioAmbisonicsOrderPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioAmbisonicsOrderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioAmbisonicsOrderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioAmbisonicsOrderPlanPanel=function renderSpatialaudioAmbisonicsOrderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioAmbisonicsOrderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioAmbisonicsOrderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioAmbisonicsOrderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioAmbisonicsOrderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioAmbisonicsOrderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioSourceLocalizationPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioSourceLocalizationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioSourceLocalizationPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioSourceLocalizationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioSourceLocalizationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioSourceLocalizationPlanPanel=function renderSpatialaudioSourceLocalizationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioSourceLocalizationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioSourceLocalizationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioSourceLocalizationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioSourceLocalizationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioSourceLocalizationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioDialogueClarityPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioDialogueClarityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioDialogueClarityPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioDialogueClarityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioDialogueClarityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioDialogueClarityPlanPanel=function renderSpatialaudioDialogueClarityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioDialogueClarityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioDialogueClarityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioDialogueClarityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioDialogueClarityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioDialogueClarityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioBassManagementPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioBassManagementPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioBassManagementPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioBassManagementPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioBassManagementPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioBassManagementPlanPanel=function renderSpatialaudioBassManagementPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioBassManagementPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioBassManagementPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioBassManagementPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioBassManagementPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioBassManagementPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioDynamicRangePlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioDynamicRangePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioDynamicRangePlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioDynamicRangePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioDynamicRangePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioDynamicRangePlanPanel=function renderSpatialaudioDynamicRangePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioDynamicRangePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioDynamicRangePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioDynamicRangePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioDynamicRangePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioDynamicRangePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioHeadTrackPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioHeadTrackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioHeadTrackPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioHeadTrackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioHeadTrackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioHeadTrackPlanPanel=function renderSpatialaudioHeadTrackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioHeadTrackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioHeadTrackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioHeadTrackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioHeadTrackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioHeadTrackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioRoomAcousticsPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioRoomAcousticsPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioRoomAcousticsPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioRoomAcousticsPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioRoomAcousticsPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioRoomAcousticsPlanPanel=function renderSpatialaudioRoomAcousticsPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioRoomAcousticsPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioRoomAcousticsPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioRoomAcousticsPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioRoomAcousticsPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioRoomAcousticsPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioExternalizationPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioExternalizationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioExternalizationPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioExternalizationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioExternalizationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioExternalizationPlanPanel=function renderSpatialaudioExternalizationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioExternalizationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioExternalizationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioExternalizationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioExternalizationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioExternalizationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioElevationCuePlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioElevationCuePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioElevationCuePlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioElevationCuePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioElevationCuePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioElevationCuePlanPanel=function renderSpatialaudioElevationCuePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioElevationCuePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioElevationCuePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioElevationCuePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioElevationCuePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioElevationCuePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioFrontBackPlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioFrontBackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioFrontBackPlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioFrontBackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioFrontBackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioFrontBackPlanPanel=function renderSpatialaudioFrontBackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioFrontBackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioFrontBackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioFrontBackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioFrontBackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioFrontBackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("spatialaudioFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('spatialaudioFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'spatialaudioFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'spatialaudioFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'spatialaudioFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpatialaudioFinalComparePlanPanel=function renderSpatialaudioFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('spatialaudioFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('spatialaudioFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('spatialaudioFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'spatialaudioFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'spatialaudioFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveBranchGraphPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveBranchGraphPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveBranchGraphPlan-card';
var l = document.createElement('div');
l.className = 'interactiveBranchGraphPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveBranchGraphPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveBranchGraphPlanPanel=function renderInteractiveBranchGraphPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveBranchGraphPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveBranchGraphPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveBranchGraphPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveBranchGraphPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveBranchGraphPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveStateMachinePlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveStateMachinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveStateMachinePlan-card';
var l = document.createElement('div');
l.className = 'interactiveStateMachinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveStateMachinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveStateMachinePlanPanel=function renderInteractiveStateMachinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveStateMachinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveStateMachinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveStateMachinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveStateMachinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveStateMachinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveChoiceWeightPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveChoiceWeightPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveChoiceWeightPlan-card';
var l = document.createElement('div');
l.className = 'interactiveChoiceWeightPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveChoiceWeightPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveChoiceWeightPlanPanel=function renderInteractiveChoiceWeightPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveChoiceWeightPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveChoiceWeightPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveChoiceWeightPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveChoiceWeightPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveChoiceWeightPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveMultiEndingPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveMultiEndingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveMultiEndingPlan-card';
var l = document.createElement('div');
l.className = 'interactiveMultiEndingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveMultiEndingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveMultiEndingPlanPanel=function renderInteractiveMultiEndingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveMultiEndingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveMultiEndingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveMultiEndingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveMultiEndingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveMultiEndingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveRewindPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveRewindPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveRewindPlan-card';
var l = document.createElement('div');
l.className = 'interactiveRewindPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveRewindPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveRewindPlanPanel=function renderInteractiveRewindPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveRewindPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveRewindPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveRewindPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveRewindPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveRewindPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveSavePointPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveSavePointPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveSavePointPlan-card';
var l = document.createElement('div');
l.className = 'interactiveSavePointPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveSavePointPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveSavePointPlanPanel=function renderInteractiveSavePointPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveSavePointPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveSavePointPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveSavePointPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveSavePointPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveSavePointPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveVariableTrackPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveVariableTrackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveVariableTrackPlan-card';
var l = document.createElement('div');
l.className = 'interactiveVariableTrackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveVariableTrackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveVariableTrackPlanPanel=function renderInteractiveVariableTrackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveVariableTrackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveVariableTrackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveVariableTrackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveVariableTrackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveVariableTrackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveConditionTriggerPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveConditionTriggerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveConditionTriggerPlan-card';
var l = document.createElement('div');
l.className = 'interactiveConditionTriggerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveConditionTriggerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveConditionTriggerPlanPanel=function renderInteractiveConditionTriggerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveConditionTriggerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveConditionTriggerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveConditionTriggerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveConditionTriggerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveConditionTriggerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveQteTolerancePlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveQteTolerancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveQteTolerancePlan-card';
var l = document.createElement('div');
l.className = 'interactiveQteTolerancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveQteTolerancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveQteTolerancePlanPanel=function renderInteractiveQteTolerancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveQteTolerancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveQteTolerancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveQteTolerancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveQteTolerancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveQteTolerancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveAudienceVotePlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveAudienceVotePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveAudienceVotePlan-card';
var l = document.createElement('div');
l.className = 'interactiveAudienceVotePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveAudienceVotePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveAudienceVotePlanPanel=function renderInteractiveAudienceVotePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveAudienceVotePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveAudienceVotePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveAudienceVotePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveAudienceVotePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveAudienceVotePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveLiveScriptPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveLiveScriptPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveLiveScriptPlan-card';
var l = document.createElement('div');
l.className = 'interactiveLiveScriptPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveLiveScriptPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveLiveScriptPlanPanel=function renderInteractiveLiveScriptPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveLiveScriptPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveLiveScriptPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveLiveScriptPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveLiveScriptPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveLiveScriptPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveRelationGraphPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveRelationGraphPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveRelationGraphPlan-card';
var l = document.createElement('div');
l.className = 'interactiveRelationGraphPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveRelationGraphPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveRelationGraphPlanPanel=function renderInteractiveRelationGraphPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveRelationGraphPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveRelationGraphPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveRelationGraphPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveRelationGraphPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveRelationGraphPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveForeshadowPayoffPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveForeshadowPayoffPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveForeshadowPayoffPlan-card';
var l = document.createElement('div');
l.className = 'interactiveForeshadowPayoffPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveForeshadowPayoffPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveForeshadowPayoffPlanPanel=function renderInteractiveForeshadowPayoffPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveForeshadowPayoffPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveForeshadowPayoffPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveForeshadowPayoffPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveForeshadowPayoffPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveForeshadowPayoffPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactivePacingBranchPlanPanel", function(){
(function(){
var panel = document.getElementById('interactivePacingBranchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactivePacingBranchPlan-card';
var l = document.createElement('div');
l.className = 'interactivePacingBranchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactivePacingBranchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractivePacingBranchPlanPanel=function renderInteractivePacingBranchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactivePacingBranchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactivePacingBranchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactivePacingBranchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactivePacingBranchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactivePacingBranchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveAccessibleChoicePlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveAccessibleChoicePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveAccessibleChoicePlan-card';
var l = document.createElement('div');
l.className = 'interactiveAccessibleChoicePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveAccessibleChoicePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveAccessibleChoicePlanPanel=function renderInteractiveAccessibleChoicePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveAccessibleChoicePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveAccessibleChoicePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveAccessibleChoicePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveAccessibleChoicePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveAccessibleChoicePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveCoverageTestPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveCoverageTestPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveCoverageTestPlan-card';
var l = document.createElement('div');
l.className = 'interactiveCoverageTestPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveCoverageTestPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveCoverageTestPlanPanel=function renderInteractiveCoverageTestPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveCoverageTestPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveCoverageTestPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveCoverageTestPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveCoverageTestPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveCoverageTestPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveDeadEndPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveDeadEndPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveDeadEndPlan-card';
var l = document.createElement('div');
l.className = 'interactiveDeadEndPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveDeadEndPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveDeadEndPlanPanel=function renderInteractiveDeadEndPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveDeadEndPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveDeadEndPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveDeadEndPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveDeadEndPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveDeadEndPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveConsistencyCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveConsistencyCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveConsistencyCheckPlan-card';
var l = document.createElement('div');
l.className = 'interactiveConsistencyCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveConsistencyCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveConsistencyCheckPlanPanel=function renderInteractiveConsistencyCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveConsistencyCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveConsistencyCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveConsistencyCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveConsistencyCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveConsistencyCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveEmotionArcPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveEmotionArcPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveEmotionArcPlan-card';
var l = document.createElement('div');
l.className = 'interactiveEmotionArcPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveEmotionArcPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveEmotionArcPlanPanel=function renderInteractiveEmotionArcPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveEmotionArcPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveEmotionArcPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveEmotionArcPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveEmotionArcPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveEmotionArcPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveReplayValuePlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveReplayValuePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveReplayValuePlan-card';
var l = document.createElement('div');
l.className = 'interactiveReplayValuePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveReplayValuePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveReplayValuePlanPanel=function renderInteractiveReplayValuePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveReplayValuePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveReplayValuePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveReplayValuePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveReplayValuePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveReplayValuePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveChoiceUiPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveChoiceUiPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveChoiceUiPlan-card';
var l = document.createElement('div');
l.className = 'interactiveChoiceUiPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveChoiceUiPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveChoiceUiPlanPanel=function renderInteractiveChoiceUiPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveChoiceUiPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveChoiceUiPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveChoiceUiPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveChoiceUiPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveChoiceUiPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveTimerChoicePlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveTimerChoicePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveTimerChoicePlan-card';
var l = document.createElement('div');
l.className = 'interactiveTimerChoicePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveTimerChoicePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveTimerChoicePlanPanel=function renderInteractiveTimerChoicePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveTimerChoicePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveTimerChoicePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveTimerChoicePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveTimerChoicePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveTimerChoicePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveHiddenChoicePlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveHiddenChoicePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveHiddenChoicePlan-card';
var l = document.createElement('div');
l.className = 'interactiveHiddenChoicePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveHiddenChoicePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveHiddenChoicePlanPanel=function renderInteractiveHiddenChoicePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveHiddenChoicePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveHiddenChoicePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveHiddenChoicePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveHiddenChoicePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveHiddenChoicePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'interactiveFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveFinalComparePlanPanel=function renderInteractiveFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneConsentPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneConsentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneConsentPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneConsentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneConsentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneConsentPlanPanel=function renderVoicecloneConsentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneConsentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneConsentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneConsentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneConsentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneConsentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneSimilarityPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneSimilarityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneSimilarityPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneSimilarityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneSimilarityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneSimilarityPlanPanel=function renderVoicecloneSimilarityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneSimilarityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneSimilarityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneSimilarityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneSimilarityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneSimilarityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneEmotionControlPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneEmotionControlPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneEmotionControlPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneEmotionControlPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneEmotionControlPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneEmotionControlPlanPanel=function renderVoicecloneEmotionControlPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneEmotionControlPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneEmotionControlPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneEmotionControlPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneEmotionControlPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneEmotionControlPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneProsodyRatePlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneProsodyRatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneProsodyRatePlan-card';
var l = document.createElement('div');
l.className = 'voicecloneProsodyRatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneProsodyRatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneProsodyRatePlanPanel=function renderVoicecloneProsodyRatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneProsodyRatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneProsodyRatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneProsodyRatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneProsodyRatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneProsodyRatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneMultilingualPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneMultilingualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneMultilingualPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneMultilingualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneMultilingualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneMultilingualPlanPanel=function renderVoicecloneMultilingualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneMultilingualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneMultilingualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneMultilingualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneMultilingualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneMultilingualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneLipsyncAlignPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneLipsyncAlignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneLipsyncAlignPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneLipsyncAlignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneLipsyncAlignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneLipsyncAlignPlanPanel=function renderVoicecloneLipsyncAlignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneLipsyncAlignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneLipsyncAlignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneLipsyncAlignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneLipsyncAlignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneLipsyncAlignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneBreathPausePlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneBreathPausePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneBreathPausePlan-card';
var l = document.createElement('div');
l.className = 'voicecloneBreathPausePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneBreathPausePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneBreathPausePlanPanel=function renderVoicecloneBreathPausePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneBreathPausePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneBreathPausePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneBreathPausePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneBreathPausePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneBreathPausePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneNoiseFloorPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneNoiseFloorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneNoiseFloorPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneNoiseFloorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneNoiseFloorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneNoiseFloorPlanPanel=function renderVoicecloneNoiseFloorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneNoiseFloorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneNoiseFloorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneNoiseFloorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneNoiseFloorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneNoiseFloorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneWatermarkTracePlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneWatermarkTracePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneWatermarkTracePlan-card';
var l = document.createElement('div');
l.className = 'voicecloneWatermarkTracePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneWatermarkTracePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneWatermarkTracePlanPanel=function renderVoicecloneWatermarkTracePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneWatermarkTracePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneWatermarkTracePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneWatermarkTracePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneWatermarkTracePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneWatermarkTracePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneAbuseGuardPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneAbuseGuardPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneAbuseGuardPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneAbuseGuardPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneAbuseGuardPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneAbuseGuardPlanPanel=function renderVoicecloneAbuseGuardPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneAbuseGuardPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneAbuseGuardPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneAbuseGuardPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneAbuseGuardPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneAbuseGuardPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneBatchDubPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneBatchDubPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneBatchDubPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneBatchDubPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneBatchDubPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneBatchDubPlanPanel=function renderVoicecloneBatchDubPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneBatchDubPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneBatchDubPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneBatchDubPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneBatchDubPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneBatchDubPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneVoiceLibraryPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneVoiceLibraryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneVoiceLibraryPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneVoiceLibraryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneVoiceLibraryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneVoiceLibraryPlanPanel=function renderVoicecloneVoiceLibraryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneVoiceLibraryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneVoiceLibraryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneVoiceLibraryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneVoiceLibraryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneVoiceLibraryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneMixFitPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneMixFitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneMixFitPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneMixFitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneMixFitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneMixFitPlanPanel=function renderVoicecloneMixFitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneMixFitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneMixFitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneMixFitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneMixFitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneMixFitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneLoudnessUnifyPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneLoudnessUnifyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneLoudnessUnifyPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneLoudnessUnifyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneLoudnessUnifyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneLoudnessUnifyPlanPanel=function renderVoicecloneLoudnessUnifyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneLoudnessUnifyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneLoudnessUnifyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneLoudnessUnifyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneLoudnessUnifyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneLoudnessUnifyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneAgeGenderPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneAgeGenderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneAgeGenderPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneAgeGenderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneAgeGenderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneAgeGenderPlanPanel=function renderVoicecloneAgeGenderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneAgeGenderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneAgeGenderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneAgeGenderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneAgeGenderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneAgeGenderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneAccentControlPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneAccentControlPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneAccentControlPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneAccentControlPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneAccentControlPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneAccentControlPlanPanel=function renderVoicecloneAccentControlPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneAccentControlPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneAccentControlPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneAccentControlPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneAccentControlPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneAccentControlPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneSingingVoicePlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneSingingVoicePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneSingingVoicePlan-card';
var l = document.createElement('div');
l.className = 'voicecloneSingingVoicePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneSingingVoicePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneSingingVoicePlanPanel=function renderVoicecloneSingingVoicePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneSingingVoicePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneSingingVoicePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneSingingVoicePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneSingingVoicePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneSingingVoicePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneWhisperShoutPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneWhisperShoutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneWhisperShoutPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneWhisperShoutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneWhisperShoutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneWhisperShoutPlanPanel=function renderVoicecloneWhisperShoutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneWhisperShoutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneWhisperShoutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneWhisperShoutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneWhisperShoutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneWhisperShoutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneReverbSpacePlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneReverbSpacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneReverbSpacePlan-card';
var l = document.createElement('div');
l.className = 'voicecloneReverbSpacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneReverbSpacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneReverbSpacePlanPanel=function renderVoicecloneReverbSpacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneReverbSpacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneReverbSpacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneReverbSpacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneReverbSpacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneReverbSpacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneDeesserPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneDeesserPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneDeesserPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneDeesserPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneDeesserPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneDeesserPlanPanel=function renderVoicecloneDeesserPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneDeesserPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneDeesserPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneDeesserPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneDeesserPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneDeesserPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voiceclonePlosivePlanPanel", function(){
(function(){
var panel = document.getElementById('voiceclonePlosivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voiceclonePlosivePlan-card';
var l = document.createElement('div');
l.className = 'voiceclonePlosivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voiceclonePlosivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoiceclonePlosivePlanPanel=function renderVoiceclonePlosivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voiceclonePlosivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voiceclonePlosivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voiceclonePlosivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voiceclonePlosivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voiceclonePlosivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneLongFormPlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneLongFormPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneLongFormPlan-card';
var l = document.createElement('div');
l.className = 'voicecloneLongFormPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneLongFormPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneLongFormPlanPanel=function renderVoicecloneLongFormPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneLongFormPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneLongFormPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneLongFormPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneLongFormPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneLongFormPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneDirectorNotePlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneDirectorNotePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneDirectorNotePlan-card';
var l = document.createElement('div');
l.className = 'voicecloneDirectorNotePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneDirectorNotePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneDirectorNotePlanPanel=function renderVoicecloneDirectorNotePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneDirectorNotePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneDirectorNotePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneDirectorNotePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneDirectorNotePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneDirectorNotePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voicecloneFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('voicecloneFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voicecloneFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'voicecloneFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voicecloneFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoicecloneFinalComparePlanPanel=function renderVoicecloneFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voicecloneFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voicecloneFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voicecloneFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voicecloneFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voicecloneFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeMotifPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeMotifPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeMotifPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeMotifPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeMotifPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeMotifPlanPanel=function renderAicomposeMotifPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeMotifPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeMotifPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeMotifPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeMotifPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeMotifPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeHarmonyPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeHarmonyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeHarmonyPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeHarmonyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeHarmonyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeHarmonyPlanPanel=function renderAicomposeHarmonyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeHarmonyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeHarmonyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeHarmonyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeHarmonyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeHarmonyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeArrangementPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeArrangementPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeArrangementPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeArrangementPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeArrangementPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeArrangementPlanPanel=function renderAicomposeArrangementPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeArrangementPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeArrangementPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeArrangementPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeArrangementPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeArrangementPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeGroovePlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeGroovePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeGroovePlan-card';
var l = document.createElement('div');
l.className = 'aicomposeGroovePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeGroovePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeGroovePlanPanel=function renderAicomposeGroovePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeGroovePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeGroovePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeGroovePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeGroovePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeGroovePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeFormPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeFormPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeFormPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeFormPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeFormPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeFormPlanPanel=function renderAicomposeFormPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeFormPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeFormPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeFormPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeFormPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeFormPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeEmotionCurvePlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeEmotionCurvePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeEmotionCurvePlan-card';
var l = document.createElement('div');
l.className = 'aicomposeEmotionCurvePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeEmotionCurvePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeEmotionCurvePlanPanel=function renderAicomposeEmotionCurvePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeEmotionCurvePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeEmotionCurvePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeEmotionCurvePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeEmotionCurvePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeEmotionCurvePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeStyleTransferPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeStyleTransferPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeStyleTransferPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeStyleTransferPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeStyleTransferPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeStyleTransferPlanPanel=function renderAicomposeStyleTransferPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeStyleTransferPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeStyleTransferPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeStyleTransferPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeStyleTransferPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeStyleTransferPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeLyricMelodyPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeLyricMelodyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeLyricMelodyPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeLyricMelodyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeLyricMelodyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeLyricMelodyPlanPanel=function renderAicomposeLyricMelodyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeLyricMelodyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeLyricMelodyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeLyricMelodyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeLyricMelodyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeLyricMelodyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeVocalBackingPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeVocalBackingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeVocalBackingPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeVocalBackingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeVocalBackingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeVocalBackingPlanPanel=function renderAicomposeVocalBackingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeVocalBackingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeVocalBackingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeVocalBackingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeVocalBackingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeVocalBackingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeMixMasterPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeMixMasterPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeMixMasterPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeMixMasterPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeMixMasterPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeMixMasterPlanPanel=function renderAicomposeMixMasterPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeMixMasterPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeMixMasterPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeMixMasterPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeMixMasterPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeMixMasterPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeCopyrightSimilarityPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeCopyrightSimilarityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeCopyrightSimilarityPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeCopyrightSimilarityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeCopyrightSimilarityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeCopyrightSimilarityPlanPanel=function renderAicomposeCopyrightSimilarityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeCopyrightSimilarityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeCopyrightSimilarityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeCopyrightSimilarityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeCopyrightSimilarityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeCopyrightSimilarityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeVariantScreenPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeVariantScreenPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeVariantScreenPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeVariantScreenPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeVariantScreenPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeVariantScreenPlanPanel=function renderAicomposeVariantScreenPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeVariantScreenPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeVariantScreenPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeVariantScreenPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeVariantScreenPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeVariantScreenPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeBeatAlignPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeBeatAlignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeBeatAlignPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeBeatAlignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeBeatAlignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeBeatAlignPlanPanel=function renderAicomposeBeatAlignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeBeatAlignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeBeatAlignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeBeatAlignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeBeatAlignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeBeatAlignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeThemeVariationPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeThemeVariationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeThemeVariationPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeThemeVariationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeThemeVariationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeThemeVariationPlanPanel=function renderAicomposeThemeVariationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeThemeVariationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeThemeVariationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeThemeVariationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeThemeVariationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeThemeVariationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeModulationBridgePlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeModulationBridgePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeModulationBridgePlan-card';
var l = document.createElement('div');
l.className = 'aicomposeModulationBridgePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeModulationBridgePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeModulationBridgePlanPanel=function renderAicomposeModulationBridgePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeModulationBridgePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeModulationBridgePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeModulationBridgePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeModulationBridgePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeModulationBridgePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeOutroPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeOutroPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeOutroPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeOutroPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeOutroPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeOutroPlanPanel=function renderAicomposeOutroPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeOutroPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeOutroPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeOutroPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeOutroPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeOutroPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeIntroHookPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeIntroHookPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeIntroHookPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeIntroHookPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeIntroHookPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeIntroHookPlanPanel=function renderAicomposeIntroHookPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeIntroHookPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeIntroHookPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeIntroHookPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeIntroHookPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeIntroHookPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeCounterpointPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeCounterpointPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeCounterpointPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeCounterpointPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeCounterpointPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeCounterpointPlanPanel=function renderAicomposeCounterpointPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeCounterpointPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeCounterpointPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeCounterpointPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeCounterpointPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeCounterpointPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeOrchestrationRangePlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeOrchestrationRangePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeOrchestrationRangePlan-card';
var l = document.createElement('div');
l.className = 'aicomposeOrchestrationRangePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeOrchestrationRangePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeOrchestrationRangePlanPanel=function renderAicomposeOrchestrationRangePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeOrchestrationRangePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeOrchestrationRangePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeOrchestrationRangePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeOrchestrationRangePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeOrchestrationRangePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeTempoMapPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeTempoMapPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeTempoMapPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeTempoMapPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeTempoMapPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeTempoMapPlanPanel=function renderAicomposeTempoMapPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeTempoMapPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeTempoMapPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeTempoMapPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeTempoMapPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeTempoMapPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeKeySignaturePlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeKeySignaturePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeKeySignaturePlan-card';
var l = document.createElement('div');
l.className = 'aicomposeKeySignaturePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeKeySignaturePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeKeySignaturePlanPanel=function renderAicomposeKeySignaturePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeKeySignaturePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeKeySignaturePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeKeySignaturePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeKeySignaturePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeKeySignaturePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeStemExportPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeStemExportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeStemExportPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeStemExportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeStemExportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeStemExportPlanPanel=function renderAicomposeStemExportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeStemExportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeStemExportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeStemExportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeStemExportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeStemExportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeLoopSeamPlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeLoopSeamPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeLoopSeamPlan-card';
var l = document.createElement('div');
l.className = 'aicomposeLoopSeamPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeLoopSeamPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeLoopSeamPlanPanel=function renderAicomposeLoopSeamPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeLoopSeamPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeLoopSeamPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeLoopSeamPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeLoopSeamPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeLoopSeamPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("aicomposeFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('aicomposeFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'aicomposeFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'aicomposeFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'aicomposeFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAicomposeFinalComparePlanPanel=function renderAicomposeFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('aicomposeFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('aicomposeFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('aicomposeFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'aicomposeFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'aicomposeFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveInertialPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveInertialPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveInertialPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveInertialPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveInertialPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveInertialPlanPanel=function renderMocapliveInertialPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveInertialPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveInertialPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveInertialPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveInertialPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveInertialPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveOpticalPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveOpticalPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveOpticalPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveOpticalPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveOpticalPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveOpticalPlanPanel=function renderMocapliveOpticalPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveOpticalPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveOpticalPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveOpticalPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveOpticalPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveOpticalPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveFaceFusionPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveFaceFusionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveFaceFusionPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveFaceFusionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveFaceFusionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveFaceFusionPlanPanel=function renderMocapliveFaceFusionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveFaceFusionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveFaceFusionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveFaceFusionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveFaceFusionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveFaceFusionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveHandTrackPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveHandTrackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveHandTrackPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveHandTrackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveHandTrackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveHandTrackPlanPanel=function renderMocapliveHandTrackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveHandTrackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveHandTrackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveHandTrackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveHandTrackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveHandTrackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveLatencyCompPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveLatencyCompPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveLatencyCompPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveLatencyCompPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveLatencyCompPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveLatencyCompPlanPanel=function renderMocapliveLatencyCompPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveLatencyCompPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveLatencyCompPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveLatencyCompPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveLatencyCompPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveLatencyCompPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveJitterFilterPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveJitterFilterPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveJitterFilterPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveJitterFilterPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveJitterFilterPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveJitterFilterPlanPanel=function renderMocapliveJitterFilterPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveJitterFilterPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveJitterFilterPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveJitterFilterPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveJitterFilterPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveJitterFilterPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveRetargetPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveRetargetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveRetargetPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveRetargetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveRetargetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveRetargetPlanPanel=function renderMocapliveRetargetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveRetargetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveRetargetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveRetargetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveRetargetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveRetargetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveFootLockPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveFootLockPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveFootLockPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveFootLockPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveFootLockPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveFootLockPlanPanel=function renderMocapliveFootLockPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveFootLockPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveFootLockPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveFootLockPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveFootLockPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveFootLockPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocaplivePropInteractPlanPanel", function(){
(function(){
var panel = document.getElementById('mocaplivePropInteractPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocaplivePropInteractPlan-card';
var l = document.createElement('div');
l.className = 'mocaplivePropInteractPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocaplivePropInteractPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocaplivePropInteractPlanPanel=function renderMocaplivePropInteractPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocaplivePropInteractPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocaplivePropInteractPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocaplivePropInteractPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocaplivePropInteractPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocaplivePropInteractPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveMultiPerformerPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveMultiPerformerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveMultiPerformerPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveMultiPerformerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveMultiPerformerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveMultiPerformerPlanPanel=function renderMocapliveMultiPerformerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveMultiPerformerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveMultiPerformerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveMultiPerformerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveMultiPerformerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveMultiPerformerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveStreamPushPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveStreamPushPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveStreamPushPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveStreamPushPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveStreamPushPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveStreamPushPlanPanel=function renderMocapliveStreamPushPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveStreamPushPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveStreamPushPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveStreamPushPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveStreamPushPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveStreamPushPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveAudienceInteractPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveAudienceInteractPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveAudienceInteractPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveAudienceInteractPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveAudienceInteractPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveAudienceInteractPlanPanel=function renderMocapliveAudienceInteractPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveAudienceInteractPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveAudienceInteractPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveAudienceInteractPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveAudienceInteractPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveAudienceInteractPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveFailoverPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveFailoverPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveFailoverPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveFailoverPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveFailoverPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveFailoverPlanPanel=function renderMocapliveFailoverPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveFailoverPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveFailoverPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveFailoverPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveFailoverPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveFailoverPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveCalibrationPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveCalibrationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveCalibrationPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveCalibrationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveCalibrationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveCalibrationPlanPanel=function renderMocapliveCalibrationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveCalibrationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveCalibrationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveCalibrationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveCalibrationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveCalibrationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveMarkerlessPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveMarkerlessPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveMarkerlessPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveMarkerlessPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveMarkerlessPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveMarkerlessPlanPanel=function renderMocapliveMarkerlessPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveMarkerlessPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveMarkerlessPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveMarkerlessPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveMarkerlessPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveMarkerlessPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveClothSimPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveClothSimPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveClothSimPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveClothSimPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveClothSimPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveClothSimPlanPanel=function renderMocapliveClothSimPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveClothSimPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveClothSimPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveClothSimPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveClothSimPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveClothSimPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveHairSimPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveHairSimPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveHairSimPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveHairSimPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveHairSimPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveHairSimPlanPanel=function renderMocapliveHairSimPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveHairSimPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveHairSimPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveHairSimPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveHairSimPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveHairSimPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveCameraSyncPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveCameraSyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveCameraSyncPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveCameraSyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveCameraSyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveCameraSyncPlanPanel=function renderMocapliveCameraSyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveCameraSyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveCameraSyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveCameraSyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveCameraSyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveCameraSyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveLightingSyncPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveLightingSyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveLightingSyncPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveLightingSyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveLightingSyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveLightingSyncPlanPanel=function renderMocapliveLightingSyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveLightingSyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveLightingSyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveLightingSyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveLightingSyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveLightingSyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveAudioSyncPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveAudioSyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveAudioSyncPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveAudioSyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveAudioSyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveAudioSyncPlanPanel=function renderMocapliveAudioSyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveAudioSyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveAudioSyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveAudioSyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveAudioSyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveAudioSyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveRehearsalPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveRehearsalPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveRehearsalPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveRehearsalPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveRehearsalPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveRehearsalPlanPanel=function renderMocapliveRehearsalPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveRehearsalPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveRehearsalPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveRehearsalPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveRehearsalPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveRehearsalPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveBackupRecordPlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveBackupRecordPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveBackupRecordPlan-card';
var l = document.createElement('div');
l.className = 'mocapliveBackupRecordPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveBackupRecordPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveBackupRecordPlanPanel=function renderMocapliveBackupRecordPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveBackupRecordPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveBackupRecordPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveBackupRecordPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveBackupRecordPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveBackupRecordPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveCostumeChangePlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveCostumeChangePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveCostumeChangePlan-card';
var l = document.createElement('div');
l.className = 'mocapliveCostumeChangePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveCostumeChangePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveCostumeChangePlanPanel=function renderMocapliveCostumeChangePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveCostumeChangePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveCostumeChangePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveCostumeChangePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveCostumeChangePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveCostumeChangePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mocapliveFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('mocapliveFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mocapliveFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'mocapliveFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mocapliveFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMocapliveFinalComparePlanPanel=function renderMocapliveFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mocapliveFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mocapliveFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mocapliveFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mocapliveFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mocapliveFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("text3dMeshGenPlanPanel", function(){
(function(){
var panel = document.getElementById('text3dMeshGenPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'text3dMeshGenPlan-card';
var l = document.createElement('div');
l.className = 'text3dMeshGenPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'text3dMeshGenPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderText3dMeshGenPlanPanel=function renderText3dMeshGenPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('text3dMeshGenPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('text3dMeshGenPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('text3dMeshGenPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'text3dMeshGenPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'text3dMeshGenPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("text3dTextureGenPlanPanel", function(){
(function(){
var panel = document.getElementById('text3dTextureGenPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'text3dTextureGenPlan-card';
var l = document.createElement('div');
l.className = 'text3dTextureGenPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'text3dTextureGenPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderText3dTextureGenPlanPanel=function renderText3dTextureGenPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('text3dTextureGenPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('text3dTextureGenPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('text3dTextureGenPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'text3dTextureGenPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'text3dTextureGenPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("text3dMaterialInferPlanPanel", function(){
(function(){
var panel = document.getElementById('text3dMaterialInferPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'text3dMaterialInferPlan-card';
var l = document.createElement('div');
l.className = 'text3dMaterialInferPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'text3dMaterialInferPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderText3dMaterialInferPlanPanel=function renderText3dMaterialInferPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('text3dMaterialInferPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('text3dMaterialInferPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('text3dMaterialInferPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'text3dMaterialInferPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'text3dMaterialInferPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  if (typeof window !== 'undefined' && typeof window.__dshRegisterDataShard === 'function') window.__dshRegisterDataShard(5, fns);
})();
