/* DSH Static Data Shard #4 (20270101-ae15) — 411 modules */
(function(){
  var fns = {};
  function reg(id, fn) { if (!fns[id]) fns[id] = []; fns[id].push(fn); }
  reg("storyboardRevisionDiffPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardRevisionDiffPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardRevisionDiffPlan-card';
var l = document.createElement('div');
l.className = 'storyboardRevisionDiffPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardRevisionDiffPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardRevisionDiffPlanPanel=function renderStoryboardRevisionDiffPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardRevisionDiffPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardRevisionDiffPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardRevisionDiffPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardRevisionDiffPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardRevisionDiffPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardReviewSignoffPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardReviewSignoffPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardReviewSignoffPlan-card';
var l = document.createElement('div');
l.className = 'storyboardReviewSignoffPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardReviewSignoffPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardReviewSignoffPlanPanel=function renderStoryboardReviewSignoffPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardReviewSignoffPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardReviewSignoffPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardReviewSignoffPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardReviewSignoffPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardReviewSignoffPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardAnimaticHandoffPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardAnimaticHandoffPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardAnimaticHandoffPlan-card';
var l = document.createElement('div');
l.className = 'storyboardAnimaticHandoffPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardAnimaticHandoffPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardAnimaticHandoffPlanPanel=function renderStoryboardAnimaticHandoffPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardAnimaticHandoffPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardAnimaticHandoffPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardAnimaticHandoffPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardAnimaticHandoffPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardAnimaticHandoffPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardAiPanelProvenancePlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardAiPanelProvenancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardAiPanelProvenancePlan-card';
var l = document.createElement('div');
l.className = 'storyboardAiPanelProvenancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardAiPanelProvenancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardAiPanelProvenancePlanPanel=function renderStoryboardAiPanelProvenancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardAiPanelProvenancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardAiPanelProvenancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardAiPanelProvenancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardAiPanelProvenancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardAiPanelProvenancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardReferenceBoardPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardReferenceBoardPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardReferenceBoardPlan-card';
var l = document.createElement('div');
l.className = 'storyboardReferenceBoardPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardReferenceBoardPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardReferenceBoardPlanPanel=function renderStoryboardReferenceBoardPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardReferenceBoardPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardReferenceBoardPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardReferenceBoardPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardReferenceBoardPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardReferenceBoardPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardBeatSheetLinkPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardBeatSheetLinkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardBeatSheetLinkPlan-card';
var l = document.createElement('div');
l.className = 'storyboardBeatSheetLinkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardBeatSheetLinkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardBeatSheetLinkPlanPanel=function renderStoryboardBeatSheetLinkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardBeatSheetLinkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardBeatSheetLinkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardBeatSheetLinkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardBeatSheetLinkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardBeatSheetLinkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardShotListSyncPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardShotListSyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardShotListSyncPlan-card';
var l = document.createElement('div');
l.className = 'storyboardShotListSyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardShotListSyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardShotListSyncPlanPanel=function renderStoryboardShotListSyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardShotListSyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardShotListSyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardShotListSyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardShotListSyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardShotListSyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardPrintPitchPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardPrintPitchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardPrintPitchPlan-card';
var l = document.createElement('div');
l.className = 'storyboardPrintPitchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardPrintPitchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardPrintPitchPlanPanel=function renderStoryboardPrintPitchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardPrintPitchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardPrintPitchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardPrintPitchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardPrintPitchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardPrintPitchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardArchiveVersionPlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardArchiveVersionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardArchiveVersionPlan-card';
var l = document.createElement('div');
l.className = 'storyboardArchiveVersionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardArchiveVersionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardArchiveVersionPlanPanel=function renderStoryboardArchiveVersionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardArchiveVersionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardArchiveVersionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardArchiveVersionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardArchiveVersionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardArchiveVersionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticScratchVoicePlanPanel", function(){
(function(){
var panel = document.getElementById('animaticScratchVoicePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticScratchVoicePlan-card';
var l = document.createElement('div');
l.className = 'animaticScratchVoicePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticScratchVoicePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticScratchVoicePlanPanel=function renderAnimaticScratchVoicePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticScratchVoicePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticScratchVoicePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticScratchVoicePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticScratchVoicePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticScratchVoicePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticTempMusicPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticTempMusicPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticTempMusicPlan-card';
var l = document.createElement('div');
l.className = 'animaticTempMusicPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticTempMusicPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticTempMusicPlanPanel=function renderAnimaticTempMusicPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticTempMusicPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticTempMusicPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticTempMusicPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticTempMusicPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticTempMusicPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticSoundFirstLaybackPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticSoundFirstLaybackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticSoundFirstLaybackPlan-card';
var l = document.createElement('div');
l.className = 'animaticSoundFirstLaybackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticSoundFirstLaybackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticSoundFirstLaybackPlanPanel=function renderAnimaticSoundFirstLaybackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticSoundFirstLaybackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticSoundFirstLaybackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticSoundFirstLaybackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticSoundFirstLaybackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticSoundFirstLaybackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticPauseHoldPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticPauseHoldPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticPauseHoldPlan-card';
var l = document.createElement('div');
l.className = 'animaticPauseHoldPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticPauseHoldPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticPauseHoldPlanPanel=function renderAnimaticPauseHoldPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticPauseHoldPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticPauseHoldPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticPauseHoldPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticPauseHoldPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticPauseHoldPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticMinimalMotionPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticMinimalMotionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticMinimalMotionPlan-card';
var l = document.createElement('div');
l.className = 'animaticMinimalMotionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticMinimalMotionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticMinimalMotionPlanPanel=function renderAnimaticMinimalMotionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticMinimalMotionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticMinimalMotionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticMinimalMotionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticMinimalMotionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticMinimalMotionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticFrameAccuracyPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticFrameAccuracyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticFrameAccuracyPlan-card';
var l = document.createElement('div');
l.className = 'animaticFrameAccuracyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticFrameAccuracyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticFrameAccuracyPlanPanel=function renderAnimaticFrameAccuracyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticFrameAccuracyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticFrameAccuracyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticFrameAccuracyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticFrameAccuracyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticFrameAccuracyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticDialogueFitPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticDialogueFitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticDialogueFitPlan-card';
var l = document.createElement('div');
l.className = 'animaticDialogueFitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticDialogueFitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticDialogueFitPlanPanel=function renderAnimaticDialogueFitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticDialogueFitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticDialogueFitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticDialogueFitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticDialogueFitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticDialogueFitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticReactionTimingPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticReactionTimingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticReactionTimingPlan-card';
var l = document.createElement('div');
l.className = 'animaticReactionTimingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticReactionTimingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticReactionTimingPlanPanel=function renderAnimaticReactionTimingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticReactionTimingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticReactionTimingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticReactionTimingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticReactionTimingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticReactionTimingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticSfxStoryOnlyPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticSfxStoryOnlyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticSfxStoryOnlyPlan-card';
var l = document.createElement('div');
l.className = 'animaticSfxStoryOnlyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticSfxStoryOnlyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticSfxStoryOnlyPlanPanel=function renderAnimaticSfxStoryOnlyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticSfxStoryOnlyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticSfxStoryOnlyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticSfxStoryOnlyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticSfxStoryOnlyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticSfxStoryOnlyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticTempVfxNotePlanPanel", function(){
(function(){
var panel = document.getElementById('animaticTempVfxNotePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticTempVfxNotePlan-card';
var l = document.createElement('div');
l.className = 'animaticTempVfxNotePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticTempVfxNotePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticTempVfxNotePlanPanel=function renderAnimaticTempVfxNotePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticTempVfxNotePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticTempVfxNotePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticTempVfxNotePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticTempVfxNotePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticTempVfxNotePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticPacingCurvePlanPanel", function(){
(function(){
var panel = document.getElementById('animaticPacingCurvePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticPacingCurvePlan-card';
var l = document.createElement('div');
l.className = 'animaticPacingCurvePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticPacingCurvePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticPacingCurvePlanPanel=function renderAnimaticPacingCurvePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticPacingCurvePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticPacingCurvePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticPacingCurvePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticPacingCurvePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticPacingCurvePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticActStructureCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticActStructureCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticActStructureCheckPlan-card';
var l = document.createElement('div');
l.className = 'animaticActStructureCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticActStructureCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticActStructureCheckPlanPanel=function renderAnimaticActStructureCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticActStructureCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticActStructureCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticActStructureCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticActStructureCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticActStructureCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticColdOpenCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticColdOpenCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticColdOpenCheckPlan-card';
var l = document.createElement('div');
l.className = 'animaticColdOpenCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticColdOpenCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticColdOpenCheckPlanPanel=function renderAnimaticColdOpenCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticColdOpenCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticColdOpenCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticColdOpenCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticColdOpenCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticColdOpenCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticEndingButtonPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticEndingButtonPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticEndingButtonPlan-card';
var l = document.createElement('div');
l.className = 'animaticEndingButtonPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticEndingButtonPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticEndingButtonPlanPanel=function renderAnimaticEndingButtonPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticEndingButtonPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticEndingButtonPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticEndingButtonPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticEndingButtonPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticEndingButtonPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticScreeningFeedbackPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticScreeningFeedbackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticScreeningFeedbackPlan-card';
var l = document.createElement('div');
l.className = 'animaticScreeningFeedbackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticScreeningFeedbackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticScreeningFeedbackPlanPanel=function renderAnimaticScreeningFeedbackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticScreeningFeedbackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticScreeningFeedbackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticScreeningFeedbackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticScreeningFeedbackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticScreeningFeedbackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticChangeCostPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticChangeCostPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticChangeCostPlan-card';
var l = document.createElement('div');
l.className = 'animaticChangeCostPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticChangeCostPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticChangeCostPlanPanel=function renderAnimaticChangeCostPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticChangeCostPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticChangeCostPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticChangeCostPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticChangeCostPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticChangeCostPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticExportSpecPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticExportSpecPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticExportSpecPlan-card';
var l = document.createElement('div');
l.className = 'animaticExportSpecPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticExportSpecPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticExportSpecPlanPanel=function renderAnimaticExportSpecPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticExportSpecPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticExportSpecPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticExportSpecPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticExportSpecPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticExportSpecPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticVersionComparePlanPanel", function(){
(function(){
var panel = document.getElementById('animaticVersionComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticVersionComparePlan-card';
var l = document.createElement('div');
l.className = 'animaticVersionComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticVersionComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticVersionComparePlanPanel=function renderAnimaticVersionComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticVersionComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticVersionComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticVersionComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticVersionComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticVersionComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticMusicBeatAlignPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticMusicBeatAlignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticMusicBeatAlignPlan-card';
var l = document.createElement('div');
l.className = 'animaticMusicBeatAlignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticMusicBeatAlignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticMusicBeatAlignPlanPanel=function renderAnimaticMusicBeatAlignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticMusicBeatAlignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticMusicBeatAlignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticMusicBeatAlignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticMusicBeatAlignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticMusicBeatAlignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticSilenceDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticSilenceDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticSilenceDesignPlan-card';
var l = document.createElement('div');
l.className = 'animaticSilenceDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticSilenceDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticSilenceDesignPlanPanel=function renderAnimaticSilenceDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticSilenceDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticSilenceDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticSilenceDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticSilenceDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticSilenceDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticVoiceCastTempPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticVoiceCastTempPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticVoiceCastTempPlan-card';
var l = document.createElement('div');
l.className = 'animaticVoiceCastTempPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticVoiceCastTempPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticVoiceCastTempPlanPanel=function renderAnimaticVoiceCastTempPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticVoiceCastTempPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticVoiceCastTempPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticVoiceCastTempPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticVoiceCastTempPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticVoiceCastTempPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticSubtitleTempPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticSubtitleTempPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticSubtitleTempPlan-card';
var l = document.createElement('div');
l.className = 'animaticSubtitleTempPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticSubtitleTempPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticSubtitleTempPlanPanel=function renderAnimaticSubtitleTempPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticSubtitleTempPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticSubtitleTempPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticSubtitleTempPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticSubtitleTempPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticSubtitleTempPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticRenderBudgetSavePlanPanel", function(){
(function(){
var panel = document.getElementById('animaticRenderBudgetSavePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticRenderBudgetSavePlan-card';
var l = document.createElement('div');
l.className = 'animaticRenderBudgetSavePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticRenderBudgetSavePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticRenderBudgetSavePlanPanel=function renderAnimaticRenderBudgetSavePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticRenderBudgetSavePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticRenderBudgetSavePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticRenderBudgetSavePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticRenderBudgetSavePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticRenderBudgetSavePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animaticDirectorApprovalPlanPanel", function(){
(function(){
var panel = document.getElementById('animaticDirectorApprovalPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animaticDirectorApprovalPlan-card';
var l = document.createElement('div');
l.className = 'animaticDirectorApprovalPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animaticDirectorApprovalPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimaticDirectorApprovalPlanPanel=function renderAnimaticDirectorApprovalPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animaticDirectorApprovalPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animaticDirectorApprovalPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animaticDirectorApprovalPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animaticDirectorApprovalPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animaticDirectorApprovalPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsGreyboxBlockoutPlanPanel", function(){
(function(){
var panel = document.getElementById('previsGreyboxBlockoutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsGreyboxBlockoutPlan-card';
var l = document.createElement('div');
l.className = 'previsGreyboxBlockoutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsGreyboxBlockoutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisGreyboxBlockoutPlanPanel=function renderPrevisGreyboxBlockoutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsGreyboxBlockoutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsGreyboxBlockoutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsGreyboxBlockoutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsGreyboxBlockoutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsGreyboxBlockoutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsLensFocalMatchPlanPanel", function(){
(function(){
var panel = document.getElementById('previsLensFocalMatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsLensFocalMatchPlan-card';
var l = document.createElement('div');
l.className = 'previsLensFocalMatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsLensFocalMatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisLensFocalMatchPlanPanel=function renderPrevisLensFocalMatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsLensFocalMatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsLensFocalMatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsLensFocalMatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsLensFocalMatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsLensFocalMatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsCameraPathPlanPanel", function(){
(function(){
var panel = document.getElementById('previsCameraPathPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsCameraPathPlan-card';
var l = document.createElement('div');
l.className = 'previsCameraPathPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsCameraPathPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisCameraPathPlanPanel=function renderPrevisCameraPathPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsCameraPathPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsCameraPathPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsCameraPathPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsCameraPathPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsCameraPathPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsActorBlockingPlanPanel", function(){
(function(){
var panel = document.getElementById('previsActorBlockingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsActorBlockingPlan-card';
var l = document.createElement('div');
l.className = 'previsActorBlockingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsActorBlockingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisActorBlockingPlanPanel=function renderPrevisActorBlockingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsActorBlockingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsActorBlockingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsActorBlockingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsActorBlockingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsActorBlockingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsEyelineSightlinePlanPanel", function(){
(function(){
var panel = document.getElementById('previsEyelineSightlinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsEyelineSightlinePlan-card';
var l = document.createElement('div');
l.className = 'previsEyelineSightlinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsEyelineSightlinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisEyelineSightlinePlanPanel=function renderPrevisEyelineSightlinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsEyelineSightlinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsEyelineSightlinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsEyelineSightlinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsEyelineSightlinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsEyelineSightlinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsVfxScalePlanPanel", function(){
(function(){
var panel = document.getElementById('previsVfxScalePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsVfxScalePlan-card';
var l = document.createElement('div');
l.className = 'previsVfxScalePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsVfxScalePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisVfxScalePlanPanel=function renderPrevisVfxScalePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsVfxScalePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsVfxScalePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsVfxScalePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsVfxScalePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsVfxScalePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsStuntvisPlanPanel", function(){
(function(){
var panel = document.getElementById('previsStuntvisPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsStuntvisPlan-card';
var l = document.createElement('div');
l.className = 'previsStuntvisPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsStuntvisPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisStuntvisPlanPanel=function renderPrevisStuntvisPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsStuntvisPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsStuntvisPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsStuntvisPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsStuntvisPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsStuntvisPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsPostvisPlatePlanPanel", function(){
(function(){
var panel = document.getElementById('previsPostvisPlatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsPostvisPlatePlan-card';
var l = document.createElement('div');
l.className = 'previsPostvisPlatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsPostvisPlatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisPostvisPlatePlanPanel=function renderPrevisPostvisPlatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsPostvisPlatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsPostvisPlatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsPostvisPlatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsPostvisPlatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsPostvisPlatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("techvisCraneTravelPlanPanel", function(){
(function(){
var panel = document.getElementById('techvisCraneTravelPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'techvisCraneTravelPlan-card';
var l = document.createElement('div');
l.className = 'techvisCraneTravelPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'techvisCraneTravelPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTechvisCraneTravelPlanPanel=function renderTechvisCraneTravelPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('techvisCraneTravelPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('techvisCraneTravelPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('techvisCraneTravelPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'techvisCraneTravelPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'techvisCraneTravelPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("techvisGreenScreenCoveragePlanPanel", function(){
(function(){
var panel = document.getElementById('techvisGreenScreenCoveragePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'techvisGreenScreenCoveragePlan-card';
var l = document.createElement('div');
l.className = 'techvisGreenScreenCoveragePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'techvisGreenScreenCoveragePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTechvisGreenScreenCoveragePlanPanel=function renderTechvisGreenScreenCoveragePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('techvisGreenScreenCoveragePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('techvisGreenScreenCoveragePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('techvisGreenScreenCoveragePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'techvisGreenScreenCoveragePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'techvisGreenScreenCoveragePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("techvisSunPositionPlanPanel", function(){
(function(){
var panel = document.getElementById('techvisSunPositionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'techvisSunPositionPlan-card';
var l = document.createElement('div');
l.className = 'techvisSunPositionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'techvisSunPositionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTechvisSunPositionPlanPanel=function renderTechvisSunPositionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('techvisSunPositionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('techvisSunPositionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('techvisSunPositionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'techvisSunPositionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'techvisSunPositionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("techvisSetDimensionPlanPanel", function(){
(function(){
var panel = document.getElementById('techvisSetDimensionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'techvisSetDimensionPlan-card';
var l = document.createElement('div');
l.className = 'techvisSetDimensionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'techvisSetDimensionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTechvisSetDimensionPlanPanel=function renderTechvisSetDimensionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('techvisSetDimensionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('techvisSetDimensionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('techvisSetDimensionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'techvisSetDimensionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'techvisSetDimensionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsKeyframeComparePlanPanel", function(){
(function(){
var panel = document.getElementById('previsKeyframeComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsKeyframeComparePlan-card';
var l = document.createElement('div');
l.className = 'previsKeyframeComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsKeyframeComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisKeyframeComparePlanPanel=function renderPrevisKeyframeComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsKeyframeComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsKeyframeComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsKeyframeComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsKeyframeComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsKeyframeComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsTimingInheritPlanPanel", function(){
(function(){
var panel = document.getElementById('previsTimingInheritPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsTimingInheritPlan-card';
var l = document.createElement('div');
l.className = 'previsTimingInheritPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsTimingInheritPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisTimingInheritPlanPanel=function renderPrevisTimingInheritPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsTimingInheritPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsTimingInheritPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsTimingInheritPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsTimingInheritPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsTimingInheritPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsAssetListDerivePlanPanel", function(){
(function(){
var panel = document.getElementById('previsAssetListDerivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsAssetListDerivePlan-card';
var l = document.createElement('div');
l.className = 'previsAssetListDerivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsAssetListDerivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisAssetListDerivePlanPanel=function renderPrevisAssetListDerivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsAssetListDerivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsAssetListDerivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsAssetListDerivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsAssetListDerivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsAssetListDerivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("previsHandoffProductionPlanPanel", function(){
(function(){
var panel = document.getElementById('previsHandoffProductionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'previsHandoffProductionPlan-card';
var l = document.createElement('div');
l.className = 'previsHandoffProductionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'previsHandoffProductionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPrevisHandoffProductionPlanPanel=function renderPrevisHandoffProductionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('previsHandoffProductionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('previsHandoffProductionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('previsHandoffProductionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'previsHandoffProductionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'previsHandoffProductionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrCueSheetPlanPanel", function(){
(function(){
var panel = document.getElementById('adrCueSheetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrCueSheetPlan-card';
var l = document.createElement('div');
l.className = 'adrCueSheetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrCueSheetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrCueSheetPlanPanel=function renderAdrCueSheetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrCueSheetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrCueSheetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrCueSheetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrCueSheetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrCueSheetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrBeepStreamerRecordPlanPanel", function(){
(function(){
var panel = document.getElementById('adrBeepStreamerRecordPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrBeepStreamerRecordPlan-card';
var l = document.createElement('div');
l.className = 'adrBeepStreamerRecordPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrBeepStreamerRecordPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrBeepStreamerRecordPlanPanel=function renderAdrBeepStreamerRecordPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrBeepStreamerRecordPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrBeepStreamerRecordPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrBeepStreamerRecordPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrBeepStreamerRecordPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrBeepStreamerRecordPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrVisemeAnchorAlignPlanPanel", function(){
(function(){
var panel = document.getElementById('adrVisemeAnchorAlignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrVisemeAnchorAlignPlan-card';
var l = document.createElement('div');
l.className = 'adrVisemeAnchorAlignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrVisemeAnchorAlignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrVisemeAnchorAlignPlanPanel=function renderAdrVisemeAnchorAlignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrVisemeAnchorAlignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrVisemeAnchorAlignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrVisemeAnchorAlignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrVisemeAnchorAlignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrVisemeAnchorAlignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrLipsyncToleranceWindowPlanPanel", function(){
(function(){
var panel = document.getElementById('adrLipsyncToleranceWindowPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrLipsyncToleranceWindowPlan-card';
var l = document.createElement('div');
l.className = 'adrLipsyncToleranceWindowPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrLipsyncToleranceWindowPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrLipsyncToleranceWindowPlanPanel=function renderAdrLipsyncToleranceWindowPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrLipsyncToleranceWindowPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrLipsyncToleranceWindowPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrLipsyncToleranceWindowPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrLipsyncToleranceWindowPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrLipsyncToleranceWindowPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrOffsetDriftFitPlanPanel", function(){
(function(){
var panel = document.getElementById('adrOffsetDriftFitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrOffsetDriftFitPlan-card';
var l = document.createElement('div');
l.className = 'adrOffsetDriftFitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrOffsetDriftFitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrOffsetDriftFitPlanPanel=function renderAdrOffsetDriftFitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrOffsetDriftFitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrOffsetDriftFitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrOffsetDriftFitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrOffsetDriftFitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrOffsetDriftFitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrRoomToneBlendPlanPanel", function(){
(function(){
var panel = document.getElementById('adrRoomToneBlendPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrRoomToneBlendPlan-card';
var l = document.createElement('div');
l.className = 'adrRoomToneBlendPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrRoomToneBlendPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrRoomToneBlendPlanPanel=function renderAdrRoomToneBlendPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrRoomToneBlendPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrRoomToneBlendPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrRoomToneBlendPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrRoomToneBlendPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrRoomToneBlendPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueEditSeamPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueEditSeamPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueEditSeamPlan-card';
var l = document.createElement('div');
l.className = 'dialogueEditSeamPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueEditSeamPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueEditSeamPlanPanel=function renderDialogueEditSeamPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueEditSeamPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueEditSeamPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueEditSeamPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueEditSeamPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueEditSeamPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrAcceptanceReportPlanPanel", function(){
(function(){
var panel = document.getElementById('adrAcceptanceReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrAcceptanceReportPlan-card';
var l = document.createElement('div');
l.className = 'adrAcceptanceReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrAcceptanceReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrAcceptanceReportPlanPanel=function renderAdrAcceptanceReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrAcceptanceReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrAcceptanceReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrAcceptanceReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrAcceptanceReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrAcceptanceReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrCuePriorityTierPlanPanel", function(){
(function(){
var panel = document.getElementById('adrCuePriorityTierPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrCuePriorityTierPlan-card';
var l = document.createElement('div');
l.className = 'adrCuePriorityTierPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrCuePriorityTierPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrCuePriorityTierPlanPanel=function renderAdrCuePriorityTierPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrCuePriorityTierPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrCuePriorityTierPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrCuePriorityTierPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrCuePriorityTierPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrCuePriorityTierPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrReplaceReasonClassPlanPanel", function(){
(function(){
var panel = document.getElementById('adrReplaceReasonClassPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrReplaceReasonClassPlan-card';
var l = document.createElement('div');
l.className = 'adrReplaceReasonClassPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrReplaceReasonClassPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrReplaceReasonClassPlanPanel=function renderAdrReplaceReasonClassPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrReplaceReasonClassPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrReplaceReasonClassPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrReplaceReasonClassPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrReplaceReasonClassPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrReplaceReasonClassPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrReferencePicturePlanPanel", function(){
(function(){
var panel = document.getElementById('adrReferencePicturePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrReferencePicturePlan-card';
var l = document.createElement('div');
l.className = 'adrReferencePicturePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrReferencePicturePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrReferencePicturePlanPanel=function renderAdrReferencePicturePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrReferencePicturePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrReferencePicturePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrReferencePicturePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrReferencePicturePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrReferencePicturePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrGuideTrackPlanPanel", function(){
(function(){
var panel = document.getElementById('adrGuideTrackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrGuideTrackPlan-card';
var l = document.createElement('div');
l.className = 'adrGuideTrackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrGuideTrackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrGuideTrackPlanPanel=function renderAdrGuideTrackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrGuideTrackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrGuideTrackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrGuideTrackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrGuideTrackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrGuideTrackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrStreamerTimingPlanPanel", function(){
(function(){
var panel = document.getElementById('adrStreamerTimingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrStreamerTimingPlan-card';
var l = document.createElement('div');
l.className = 'adrStreamerTimingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrStreamerTimingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrStreamerTimingPlanPanel=function renderAdrStreamerTimingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrStreamerTimingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrStreamerTimingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrStreamerTimingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrStreamerTimingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrStreamerTimingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrTakeCountPlanPanel", function(){
(function(){
var panel = document.getElementById('adrTakeCountPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrTakeCountPlan-card';
var l = document.createElement('div');
l.className = 'adrTakeCountPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrTakeCountPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrTakeCountPlanPanel=function renderAdrTakeCountPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrTakeCountPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrTakeCountPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrTakeCountPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrTakeCountPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrTakeCountPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrNoiseFloorPlanPanel", function(){
(function(){
var panel = document.getElementById('adrNoiseFloorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrNoiseFloorPlan-card';
var l = document.createElement('div');
l.className = 'adrNoiseFloorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrNoiseFloorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrNoiseFloorPlanPanel=function renderAdrNoiseFloorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrNoiseFloorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrNoiseFloorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrNoiseFloorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrNoiseFloorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrNoiseFloorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrPeakLevelPlanPanel", function(){
(function(){
var panel = document.getElementById('adrPeakLevelPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrPeakLevelPlan-card';
var l = document.createElement('div');
l.className = 'adrPeakLevelPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrPeakLevelPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrPeakLevelPlanPanel=function renderAdrPeakLevelPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrPeakLevelPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrPeakLevelPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrPeakLevelPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrPeakLevelPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrPeakLevelPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrAnchorDensityPlanPanel", function(){
(function(){
var panel = document.getElementById('adrAnchorDensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrAnchorDensityPlan-card';
var l = document.createElement('div');
l.className = 'adrAnchorDensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrAnchorDensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrAnchorDensityPlanPanel=function renderAdrAnchorDensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrAnchorDensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrAnchorDensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrAnchorDensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrAnchorDensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrAnchorDensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrElasticStretchLimitPlanPanel", function(){
(function(){
var panel = document.getElementById('adrElasticStretchLimitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrElasticStretchLimitPlan-card';
var l = document.createElement('div');
l.className = 'adrElasticStretchLimitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrElasticStretchLimitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrElasticStretchLimitPlanPanel=function renderAdrElasticStretchLimitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrElasticStretchLimitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrElasticStretchLimitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrElasticStretchLimitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrElasticStretchLimitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrElasticStretchLimitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrToleranceBandCountPlanPanel", function(){
(function(){
var panel = document.getElementById('adrToleranceBandCountPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrToleranceBandCountPlan-card';
var l = document.createElement('div');
l.className = 'adrToleranceBandCountPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrToleranceBandCountPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrToleranceBandCountPlanPanel=function renderAdrToleranceBandCountPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrToleranceBandCountPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrToleranceBandCountPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrToleranceBandCountPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrToleranceBandCountPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrToleranceBandCountPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrEarlyAudioCountPlanPanel", function(){
(function(){
var panel = document.getElementById('adrEarlyAudioCountPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrEarlyAudioCountPlan-card';
var l = document.createElement('div');
l.className = 'adrEarlyAudioCountPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrEarlyAudioCountPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrEarlyAudioCountPlanPanel=function renderAdrEarlyAudioCountPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrEarlyAudioCountPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrEarlyAudioCountPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrEarlyAudioCountPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrEarlyAudioCountPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrEarlyAudioCountPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrDriftRatePlanPanel", function(){
(function(){
var panel = document.getElementById('adrDriftRatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrDriftRatePlan-card';
var l = document.createElement('div');
l.className = 'adrDriftRatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrDriftRatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrDriftRatePlanPanel=function renderAdrDriftRatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrDriftRatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrDriftRatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrDriftRatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrDriftRatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrDriftRatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrConformRatePlanPanel", function(){
(function(){
var panel = document.getElementById('adrConformRatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrConformRatePlan-card';
var l = document.createElement('div');
l.className = 'adrConformRatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrConformRatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrConformRatePlanPanel=function renderAdrConformRatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrConformRatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrConformRatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrConformRatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrConformRatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrConformRatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrRoomToneContinuityPlanPanel", function(){
(function(){
var panel = document.getElementById('adrRoomToneContinuityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrRoomToneContinuityPlan-card';
var l = document.createElement('div');
l.className = 'adrRoomToneContinuityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrRoomToneContinuityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrRoomToneContinuityPlanPanel=function renderAdrRoomToneContinuityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrRoomToneContinuityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrRoomToneContinuityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrRoomToneContinuityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrRoomToneContinuityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrRoomToneContinuityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrReverbMatchPlanPanel", function(){
(function(){
var panel = document.getElementById('adrReverbMatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrReverbMatchPlan-card';
var l = document.createElement('div');
l.className = 'adrReverbMatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrReverbMatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrReverbMatchPlanPanel=function renderAdrReverbMatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrReverbMatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrReverbMatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrReverbMatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrReverbMatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrReverbMatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrPerspectiveDistancePlanPanel", function(){
(function(){
var panel = document.getElementById('adrPerspectiveDistancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrPerspectiveDistancePlan-card';
var l = document.createElement('div');
l.className = 'adrPerspectiveDistancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrPerspectiveDistancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrPerspectiveDistancePlanPanel=function renderAdrPerspectiveDistancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrPerspectiveDistancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrPerspectiveDistancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrPerspectiveDistancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrPerspectiveDistancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrPerspectiveDistancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrDialogueLevelBandPlanPanel", function(){
(function(){
var panel = document.getElementById('adrDialogueLevelBandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrDialogueLevelBandPlan-card';
var l = document.createElement('div');
l.className = 'adrDialogueLevelBandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrDialogueLevelBandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrDialogueLevelBandPlanPanel=function renderAdrDialogueLevelBandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrDialogueLevelBandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrDialogueLevelBandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrDialogueLevelBandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrDialogueLevelBandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrDialogueLevelBandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrBreathKeepPlanPanel", function(){
(function(){
var panel = document.getElementById('adrBreathKeepPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrBreathKeepPlan-card';
var l = document.createElement('div');
l.className = 'adrBreathKeepPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrBreathKeepPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrBreathKeepPlanPanel=function renderAdrBreathKeepPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrBreathKeepPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrBreathKeepPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrBreathKeepPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrBreathKeepPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrBreathKeepPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrSpliceCrossfadePlanPanel", function(){
(function(){
var panel = document.getElementById('adrSpliceCrossfadePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrSpliceCrossfadePlan-card';
var l = document.createElement('div');
l.className = 'adrSpliceCrossfadePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrSpliceCrossfadePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrSpliceCrossfadePlanPanel=function renderAdrSpliceCrossfadePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrSpliceCrossfadePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrSpliceCrossfadePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrSpliceCrossfadePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrSpliceCrossfadePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrSpliceCrossfadePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrRerecordListPlanPanel", function(){
(function(){
var panel = document.getElementById('adrRerecordListPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrRerecordListPlan-card';
var l = document.createElement('div');
l.className = 'adrRerecordListPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrRerecordListPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrRerecordListPlanPanel=function renderAdrRerecordListPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrRerecordListPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrRerecordListPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrRerecordListPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrRerecordListPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrRerecordListPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrSessionReportPlanPanel", function(){
(function(){
var panel = document.getElementById('adrSessionReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrSessionReportPlan-card';
var l = document.createElement('div');
l.className = 'adrSessionReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrSessionReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrSessionReportPlanPanel=function renderAdrSessionReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrSessionReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrSessionReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrSessionReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrSessionReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrSessionReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrVisemePresetLinkPlanPanel", function(){
(function(){
var panel = document.getElementById('adrVisemePresetLinkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrVisemePresetLinkPlan-card';
var l = document.createElement('div');
l.className = 'adrVisemePresetLinkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrVisemePresetLinkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrVisemePresetLinkPlanPanel=function renderAdrVisemePresetLinkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrVisemePresetLinkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrVisemePresetLinkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrVisemePresetLinkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrVisemePresetLinkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrVisemePresetLinkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("adrArchiveCuePlanPanel", function(){
(function(){
var panel = document.getElementById('adrArchiveCuePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'adrArchiveCuePlan-card';
var l = document.createElement('div');
l.className = 'adrArchiveCuePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'adrArchiveCuePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAdrArchiveCuePlanPanel=function renderAdrArchiveCuePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('adrArchiveCuePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('adrArchiveCuePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('adrArchiveCuePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'adrArchiveCuePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'adrArchiveCuePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueTakeSelectPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueTakeSelectPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueTakeSelectPlan-card';
var l = document.createElement('div');
l.className = 'dialogueTakeSelectPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueTakeSelectPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueTakeSelectPlanPanel=function renderDialogueTakeSelectPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueTakeSelectPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueTakeSelectPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueTakeSelectPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueTakeSelectPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueTakeSelectPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueCompSplicePlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueCompSplicePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueCompSplicePlan-card';
var l = document.createElement('div');
l.className = 'dialogueCompSplicePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueCompSplicePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueCompSplicePlanPanel=function renderDialogueCompSplicePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueCompSplicePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueCompSplicePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueCompSplicePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueCompSplicePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueCompSplicePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueDenoisePlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueDenoisePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueDenoisePlan-card';
var l = document.createElement('div');
l.className = 'dialogueDenoisePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueDenoisePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueDenoisePlanPanel=function renderDialogueDenoisePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueDenoisePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueDenoisePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueDenoisePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueDenoisePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueDenoisePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueDeessPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueDeessPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueDeessPlan-card';
var l = document.createElement('div');
l.className = 'dialogueDeessPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueDeessPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueDeessPlanPanel=function renderDialogueDeessPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueDeessPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueDeessPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueDeessPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueDeessPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueDeessPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialoguePlosiveTamePlanPanel", function(){
(function(){
var panel = document.getElementById('dialoguePlosiveTamePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialoguePlosiveTamePlan-card';
var l = document.createElement('div');
l.className = 'dialoguePlosiveTamePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialoguePlosiveTamePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialoguePlosiveTamePlanPanel=function renderDialoguePlosiveTamePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialoguePlosiveTamePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialoguePlosiveTamePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialoguePlosiveTamePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialoguePlosiveTamePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialoguePlosiveTamePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueMouthClickPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueMouthClickPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueMouthClickPlan-card';
var l = document.createElement('div');
l.className = 'dialogueMouthClickPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueMouthClickPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueMouthClickPlanPanel=function renderDialogueMouthClickPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueMouthClickPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueMouthClickPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueMouthClickPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueMouthClickPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueMouthClickPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueFillNoisePlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueFillNoisePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueFillNoisePlan-card';
var l = document.createElement('div');
l.className = 'dialogueFillNoisePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueFillNoisePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueFillNoisePlanPanel=function renderDialogueFillNoisePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueFillNoisePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueFillNoisePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueFillNoisePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueFillNoisePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueFillNoisePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueLevelRidePlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueLevelRidePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueLevelRidePlan-card';
var l = document.createElement('div');
l.className = 'dialogueLevelRidePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueLevelRidePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueLevelRidePlanPanel=function renderDialogueLevelRidePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueLevelRidePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueLevelRidePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueLevelRidePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueLevelRidePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueLevelRidePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueCompressionPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueCompressionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueCompressionPlan-card';
var l = document.createElement('div');
l.className = 'dialogueCompressionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueCompressionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueCompressionPlanPanel=function renderDialogueCompressionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueCompressionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueCompressionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueCompressionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueCompressionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueCompressionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueEqMatchPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueEqMatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueEqMatchPlan-card';
var l = document.createElement('div');
l.className = 'dialogueEqMatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueEqMatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueEqMatchPlanPanel=function renderDialogueEqMatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueEqMatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueEqMatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueEqMatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueEqMatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueEqMatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueDereverbPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueDereverbPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueDereverbPlan-card';
var l = document.createElement('div');
l.className = 'dialogueDereverbPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueDereverbPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueDereverbPlanPanel=function renderDialogueDereverbPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueDereverbPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueDereverbPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueDereverbPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueDereverbPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueDereverbPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueSpaceMatchPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueSpaceMatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueSpaceMatchPlan-card';
var l = document.createElement('div');
l.className = 'dialogueSpaceMatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueSpaceMatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueSpaceMatchPlanPanel=function renderDialogueSpaceMatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueSpaceMatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueSpaceMatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueSpaceMatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueSpaceMatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueSpaceMatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueOffscreenVoicePlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueOffscreenVoicePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueOffscreenVoicePlan-card';
var l = document.createElement('div');
l.className = 'dialogueOffscreenVoicePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueOffscreenVoicePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueOffscreenVoicePlanPanel=function renderDialogueOffscreenVoicePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueOffscreenVoicePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueOffscreenVoicePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueOffscreenVoicePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueOffscreenVoicePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueOffscreenVoicePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueWallaPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueWallaPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueWallaPlan-card';
var l = document.createElement('div');
l.className = 'dialogueWallaPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueWallaPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueWallaPlanPanel=function renderDialogueWallaPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueWallaPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueWallaPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueWallaPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueWallaPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueWallaPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialoguePhoneVoicePlanPanel", function(){
(function(){
var panel = document.getElementById('dialoguePhoneVoicePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialoguePhoneVoicePlan-card';
var l = document.createElement('div');
l.className = 'dialoguePhoneVoicePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialoguePhoneVoicePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialoguePhoneVoicePlanPanel=function renderDialoguePhoneVoicePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialoguePhoneVoicePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialoguePhoneVoicePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialoguePhoneVoicePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialoguePhoneVoicePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialoguePhoneVoicePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueBroadcastVoicePlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueBroadcastVoicePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueBroadcastVoicePlan-card';
var l = document.createElement('div');
l.className = 'dialogueBroadcastVoicePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueBroadcastVoicePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueBroadcastVoicePlanPanel=function renderDialogueBroadcastVoicePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueBroadcastVoicePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueBroadcastVoicePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueBroadcastVoicePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueBroadcastVoicePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueBroadcastVoicePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueInnerMonologuePlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueInnerMonologuePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueInnerMonologuePlan-card';
var l = document.createElement('div');
l.className = 'dialogueInnerMonologuePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueInnerMonologuePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueInnerMonologuePlanPanel=function renderDialogueInnerMonologuePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueInnerMonologuePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueInnerMonologuePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueInnerMonologuePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueInnerMonologuePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueInnerMonologuePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueNarrationPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueNarrationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueNarrationPlan-card';
var l = document.createElement('div');
l.className = 'dialogueNarrationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueNarrationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueNarrationPlanPanel=function renderDialogueNarrationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueNarrationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueNarrationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueNarrationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueNarrationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueNarrationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueMultilingualPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueMultilingualPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueMultilingualPlan-card';
var l = document.createElement('div');
l.className = 'dialogueMultilingualPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueMultilingualPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueMultilingualPlanPanel=function renderDialogueMultilingualPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueMultilingualPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueMultilingualPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueMultilingualPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueMultilingualPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueMultilingualPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueSubtitleAlignPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueSubtitleAlignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueSubtitleAlignPlan-card';
var l = document.createElement('div');
l.className = 'dialogueSubtitleAlignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueSubtitleAlignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueSubtitleAlignPlanPanel=function renderDialogueSubtitleAlignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueSubtitleAlignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueSubtitleAlignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueSubtitleAlignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueSubtitleAlignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueSubtitleAlignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueHearingAccessPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueHearingAccessPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueHearingAccessPlan-card';
var l = document.createElement('div');
l.className = 'dialogueHearingAccessPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueHearingAccessPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueHearingAccessPlanPanel=function renderDialogueHearingAccessPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueHearingAccessPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueHearingAccessPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueHearingAccessPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueHearingAccessPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueHearingAccessPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueLoudnessPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueLoudnessPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueLoudnessPlan-card';
var l = document.createElement('div');
l.className = 'dialogueLoudnessPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueLoudnessPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueLoudnessPlanPanel=function renderDialogueLoudnessPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueLoudnessPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueLoudnessPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueLoudnessPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueLoudnessPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueLoudnessPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueMasterBusPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueMasterBusPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueMasterBusPlan-card';
var l = document.createElement('div');
l.className = 'dialogueMasterBusPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueMasterBusPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueMasterBusPlanPanel=function renderDialogueMasterBusPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueMasterBusPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueMasterBusPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueMasterBusPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueMasterBusPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueMasterBusPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dialogueDeliverySpecPlanPanel", function(){
(function(){
var panel = document.getElementById('dialogueDeliverySpecPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dialogueDeliverySpecPlan-card';
var l = document.createElement('div');
l.className = 'dialogueDeliverySpecPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dialogueDeliverySpecPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDialogueDeliverySpecPlanPanel=function renderDialogueDeliverySpecPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dialogueDeliverySpecPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dialogueDeliverySpecPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dialogueDeliverySpecPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dialogueDeliverySpecPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dialogueDeliverySpecPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubCastVoicePlanPanel", function(){
(function(){
var panel = document.getElementById('dubCastVoicePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubCastVoicePlan-card';
var l = document.createElement('div');
l.className = 'dubCastVoicePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubCastVoicePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubCastVoicePlanPanel=function renderDubCastVoicePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubCastVoicePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubCastVoicePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubCastVoicePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubCastVoicePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubCastVoicePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubVoiceConsistencyPlanPanel", function(){
(function(){
var panel = document.getElementById('dubVoiceConsistencyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubVoiceConsistencyPlan-card';
var l = document.createElement('div');
l.className = 'dubVoiceConsistencyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubVoiceConsistencyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubVoiceConsistencyPlanPanel=function renderDubVoiceConsistencyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubVoiceConsistencyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubVoiceConsistencyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubVoiceConsistencyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubVoiceConsistencyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubVoiceConsistencyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubEmotionArcPlanPanel", function(){
(function(){
var panel = document.getElementById('dubEmotionArcPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubEmotionArcPlan-card';
var l = document.createElement('div');
l.className = 'dubEmotionArcPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubEmotionArcPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubEmotionArcPlanPanel=function renderDubEmotionArcPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubEmotionArcPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubEmotionArcPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubEmotionArcPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubEmotionArcPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubEmotionArcPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubSpeechRatePlanPanel", function(){
(function(){
var panel = document.getElementById('dubSpeechRatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubSpeechRatePlan-card';
var l = document.createElement('div');
l.className = 'dubSpeechRatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubSpeechRatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubSpeechRatePlanPanel=function renderDubSpeechRatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubSpeechRatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubSpeechRatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubSpeechRatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubSpeechRatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubSpeechRatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubPauseDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('dubPauseDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubPauseDesignPlan-card';
var l = document.createElement('div');
l.className = 'dubPauseDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubPauseDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubPauseDesignPlanPanel=function renderDubPauseDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubPauseDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubPauseDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubPauseDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubPauseDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubPauseDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubStressEmphasisPlanPanel", function(){
(function(){
var panel = document.getElementById('dubStressEmphasisPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubStressEmphasisPlan-card';
var l = document.createElement('div');
l.className = 'dubStressEmphasisPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubStressEmphasisPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubStressEmphasisPlanPanel=function renderDubStressEmphasisPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubStressEmphasisPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubStressEmphasisPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubStressEmphasisPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubStressEmphasisPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubStressEmphasisPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubAccentPlanPanel", function(){
(function(){
var panel = document.getElementById('dubAccentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubAccentPlan-card';
var l = document.createElement('div');
l.className = 'dubAccentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubAccentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubAccentPlanPanel=function renderDubAccentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubAccentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubAccentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubAccentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubAccentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubAccentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubAgeVoicePlanPanel", function(){
(function(){
var panel = document.getElementById('dubAgeVoicePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubAgeVoicePlan-card';
var l = document.createElement('div');
l.className = 'dubAgeVoicePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubAgeVoicePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubAgeVoicePlanPanel=function renderDubAgeVoicePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubAgeVoicePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubAgeVoicePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubAgeVoicePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubAgeVoicePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubAgeVoicePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubVisemePresetPlanPanel", function(){
(function(){
var panel = document.getElementById('dubVisemePresetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubVisemePresetPlan-card';
var l = document.createElement('div');
l.className = 'dubVisemePresetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubVisemePresetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubVisemePresetPlanPanel=function renderDubVisemePresetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubVisemePresetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubVisemePresetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubVisemePresetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubVisemePresetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubVisemePresetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubVisemeTimingPlanPanel", function(){
(function(){
var panel = document.getElementById('dubVisemeTimingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubVisemeTimingPlan-card';
var l = document.createElement('div');
l.className = 'dubVisemeTimingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubVisemeTimingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubVisemeTimingPlanPanel=function renderDubVisemeTimingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubVisemeTimingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubVisemeTimingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubVisemeTimingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubVisemeTimingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubVisemeTimingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubLipClosureCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('dubLipClosureCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubLipClosureCheckPlan-card';
var l = document.createElement('div');
l.className = 'dubLipClosureCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubLipClosureCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubLipClosureCheckPlanPanel=function renderDubLipClosureCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubLipClosureCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubLipClosureCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubLipClosureCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubLipClosureCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubLipClosureCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubSibilantCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('dubSibilantCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubSibilantCheckPlan-card';
var l = document.createElement('div');
l.className = 'dubSibilantCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubSibilantCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubSibilantCheckPlanPanel=function renderDubSibilantCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubSibilantCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubSibilantCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubSibilantCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubSibilantCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubSibilantCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubDriftMonitorPlanPanel", function(){
(function(){
var panel = document.getElementById('dubDriftMonitorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubDriftMonitorPlan-card';
var l = document.createElement('div');
l.className = 'dubDriftMonitorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubDriftMonitorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubDriftMonitorPlanPanel=function renderDubDriftMonitorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubDriftMonitorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubDriftMonitorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubDriftMonitorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubDriftMonitorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubDriftMonitorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubBatchAcceptancePlanPanel", function(){
(function(){
var panel = document.getElementById('dubBatchAcceptancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubBatchAcceptancePlan-card';
var l = document.createElement('div');
l.className = 'dubBatchAcceptancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubBatchAcceptancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubBatchAcceptancePlanPanel=function renderDubBatchAcceptancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubBatchAcceptancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubBatchAcceptancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubBatchAcceptancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubBatchAcceptancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubBatchAcceptancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubRerecordLoopPlanPanel", function(){
(function(){
var panel = document.getElementById('dubRerecordLoopPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubRerecordLoopPlan-card';
var l = document.createElement('div');
l.className = 'dubRerecordLoopPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubRerecordLoopPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubRerecordLoopPlanPanel=function renderDubRerecordLoopPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubRerecordLoopPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubRerecordLoopPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubRerecordLoopPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubRerecordLoopPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubRerecordLoopPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dubFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('dubFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dubFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'dubFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dubFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDubFinalComparePlanPanel=function renderDubFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dubFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dubFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dubFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dubFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dubFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyCueSheetPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyCueSheetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyCueSheetPlan-card';
var l = document.createElement('div');
l.className = 'foleyCueSheetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyCueSheetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyCueSheetPlanPanel=function renderFoleyCueSheetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyCueSheetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyCueSheetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyCueSheetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyCueSheetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyCueSheetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyFootstepSurfacePlanPanel", function(){
(function(){
var panel = document.getElementById('foleyFootstepSurfacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyFootstepSurfacePlan-card';
var l = document.createElement('div');
l.className = 'foleyFootstepSurfacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyFootstepSurfacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyFootstepSurfacePlanPanel=function renderFoleyFootstepSurfacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyFootstepSurfacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyFootstepSurfacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyFootstepSurfacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyFootstepSurfacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyFootstepSurfacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyClothMovementPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyClothMovementPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyClothMovementPlan-card';
var l = document.createElement('div');
l.className = 'foleyClothMovementPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyClothMovementPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyClothMovementPlanPanel=function renderFoleyClothMovementPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyClothMovementPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyClothMovementPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyClothMovementPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyClothMovementPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyClothMovementPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyPropHandlingPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyPropHandlingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyPropHandlingPlan-card';
var l = document.createElement('div');
l.className = 'foleyPropHandlingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyPropHandlingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyPropHandlingPlanPanel=function renderFoleyPropHandlingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyPropHandlingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyPropHandlingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyPropHandlingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyPropHandlingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyPropHandlingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleySyncAnchorPlanPanel", function(){
(function(){
var panel = document.getElementById('foleySyncAnchorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleySyncAnchorPlan-card';
var l = document.createElement('div');
l.className = 'foleySyncAnchorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleySyncAnchorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleySyncAnchorPlanPanel=function renderFoleySyncAnchorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleySyncAnchorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleySyncAnchorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleySyncAnchorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleySyncAnchorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleySyncAnchorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyPerspectivePlanPanel", function(){
(function(){
var panel = document.getElementById('foleyPerspectivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyPerspectivePlan-card';
var l = document.createElement('div');
l.className = 'foleyPerspectivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyPerspectivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyPerspectivePlanPanel=function renderFoleyPerspectivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyPerspectivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyPerspectivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyPerspectivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyPerspectivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyPerspectivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyStageNoisePlanPanel", function(){
(function(){
var panel = document.getElementById('foleyStageNoisePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyStageNoisePlan-card';
var l = document.createElement('div');
l.className = 'foleyStageNoisePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyStageNoisePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyStageNoisePlanPanel=function renderFoleyStageNoisePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyStageNoisePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyStageNoisePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyStageNoisePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyStageNoisePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyStageNoisePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyTakeSelectPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyTakeSelectPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyTakeSelectPlan-card';
var l = document.createElement('div');
l.className = 'foleyTakeSelectPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyTakeSelectPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyTakeSelectPlanPanel=function renderFoleyTakeSelectPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyTakeSelectPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyTakeSelectPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyTakeSelectPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyTakeSelectPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyTakeSelectPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyLayerStackPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyLayerStackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyLayerStackPlan-card';
var l = document.createElement('div');
l.className = 'foleyLayerStackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyLayerStackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyLayerStackPlanPanel=function renderFoleyLayerStackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyLayerStackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyLayerStackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyLayerStackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyLayerStackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyLayerStackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyDuckDialoguePlanPanel", function(){
(function(){
var panel = document.getElementById('foleyDuckDialoguePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyDuckDialoguePlan-card';
var l = document.createElement('div');
l.className = 'foleyDuckDialoguePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyDuckDialoguePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyDuckDialoguePlanPanel=function renderFoleyDuckDialoguePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyDuckDialoguePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyDuckDialoguePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyDuckDialoguePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyDuckDialoguePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyDuckDialoguePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyWeatherInteractionPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyWeatherInteractionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyWeatherInteractionPlan-card';
var l = document.createElement('div');
l.className = 'foleyWeatherInteractionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyWeatherInteractionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyWeatherInteractionPlanPanel=function renderFoleyWeatherInteractionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyWeatherInteractionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyWeatherInteractionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyWeatherInteractionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyWeatherInteractionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyWeatherInteractionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyWaterSplashPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyWaterSplashPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyWaterSplashPlan-card';
var l = document.createElement('div');
l.className = 'foleyWaterSplashPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyWaterSplashPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyWaterSplashPlanPanel=function renderFoleyWaterSplashPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyWaterSplashPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyWaterSplashPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyWaterSplashPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyWaterSplashPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyWaterSplashPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyImpactWeightPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyImpactWeightPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyImpactWeightPlan-card';
var l = document.createElement('div');
l.className = 'foleyImpactWeightPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyImpactWeightPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyImpactWeightPlanPanel=function renderFoleyImpactWeightPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyImpactWeightPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyImpactWeightPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyImpactWeightPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyImpactWeightPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyImpactWeightPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyGlassBreakPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyGlassBreakPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyGlassBreakPlan-card';
var l = document.createElement('div');
l.className = 'foleyGlassBreakPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyGlassBreakPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyGlassBreakPlanPanel=function renderFoleyGlassBreakPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyGlassBreakPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyGlassBreakPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyGlassBreakPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyGlassBreakPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyGlassBreakPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyWoodCreakPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyWoodCreakPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyWoodCreakPlan-card';
var l = document.createElement('div');
l.className = 'foleyWoodCreakPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyWoodCreakPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyWoodCreakPlanPanel=function renderFoleyWoodCreakPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyWoodCreakPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyWoodCreakPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyWoodCreakPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyWoodCreakPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyWoodCreakPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyMetalClangPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyMetalClangPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyMetalClangPlan-card';
var l = document.createElement('div');
l.className = 'foleyMetalClangPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyMetalClangPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyMetalClangPlanPanel=function renderFoleyMetalClangPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyMetalClangPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyMetalClangPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyMetalClangPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyMetalClangPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyMetalClangPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyPaperRustlePlanPanel", function(){
(function(){
var panel = document.getElementById('foleyPaperRustlePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyPaperRustlePlan-card';
var l = document.createElement('div');
l.className = 'foleyPaperRustlePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyPaperRustlePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyPaperRustlePlanPanel=function renderFoleyPaperRustlePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyPaperRustlePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyPaperRustlePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyPaperRustlePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyPaperRustlePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyPaperRustlePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyFoodEatingPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyFoodEatingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyFoodEatingPlan-card';
var l = document.createElement('div');
l.className = 'foleyFoodEatingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyFoodEatingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyFoodEatingPlanPanel=function renderFoleyFoodEatingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyFoodEatingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyFoodEatingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyFoodEatingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyFoodEatingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyFoodEatingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyAnimalMovementPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyAnimalMovementPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyAnimalMovementPlan-card';
var l = document.createElement('div');
l.className = 'foleyAnimalMovementPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyAnimalMovementPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyAnimalMovementPlanPanel=function renderFoleyAnimalMovementPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyAnimalMovementPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyAnimalMovementPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyAnimalMovementPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyAnimalMovementPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyAnimalMovementPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyVehicleInteriorPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyVehicleInteriorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyVehicleInteriorPlan-card';
var l = document.createElement('div');
l.className = 'foleyVehicleInteriorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyVehicleInteriorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyVehicleInteriorPlanPanel=function renderFoleyVehicleInteriorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyVehicleInteriorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyVehicleInteriorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyVehicleInteriorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyVehicleInteriorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyVehicleInteriorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyWeaponHandlingPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyWeaponHandlingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyWeaponHandlingPlan-card';
var l = document.createElement('div');
l.className = 'foleyWeaponHandlingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyWeaponHandlingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyWeaponHandlingPlanPanel=function renderFoleyWeaponHandlingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyWeaponHandlingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyWeaponHandlingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyWeaponHandlingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyWeaponHandlingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyWeaponHandlingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyMagicEffectPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyMagicEffectPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyMagicEffectPlan-card';
var l = document.createElement('div');
l.className = 'foleyMagicEffectPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyMagicEffectPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyMagicEffectPlanPanel=function renderFoleyMagicEffectPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyMagicEffectPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyMagicEffectPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyMagicEffectPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyMagicEffectPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyMagicEffectPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyArchiveCuePlanPanel", function(){
(function(){
var panel = document.getElementById('foleyArchiveCuePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyArchiveCuePlan-card';
var l = document.createElement('div');
l.className = 'foleyArchiveCuePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyArchiveCuePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyArchiveCuePlanPanel=function renderFoleyArchiveCuePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyArchiveCuePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyArchiveCuePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyArchiveCuePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyArchiveCuePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyArchiveCuePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleyAcceptanceReportPlanPanel", function(){
(function(){
var panel = document.getElementById('foleyAcceptanceReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleyAcceptanceReportPlan-card';
var l = document.createElement('div');
l.className = 'foleyAcceptanceReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleyAcceptanceReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleyAcceptanceReportPlanPanel=function renderFoleyAcceptanceReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleyAcceptanceReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleyAcceptanceReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleyAcceptanceReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleyAcceptanceReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleyAcceptanceReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceBedDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceBedDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceBedDesignPlan-card';
var l = document.createElement('div');
l.className = 'ambienceBedDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceBedDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceBedDesignPlanPanel=function renderAmbienceBedDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceBedDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceBedDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceBedDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceBedDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceBedDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceRoomToneCapturePlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceRoomToneCapturePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceRoomToneCapturePlan-card';
var l = document.createElement('div');
l.className = 'ambienceRoomToneCapturePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceRoomToneCapturePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceRoomToneCapturePlanPanel=function renderAmbienceRoomToneCapturePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceRoomToneCapturePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceRoomToneCapturePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceRoomToneCapturePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceRoomToneCapturePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceRoomToneCapturePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceExteriorWindPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceExteriorWindPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceExteriorWindPlan-card';
var l = document.createElement('div');
l.className = 'ambienceExteriorWindPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceExteriorWindPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceExteriorWindPlanPanel=function renderAmbienceExteriorWindPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceExteriorWindPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceExteriorWindPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceExteriorWindPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceExteriorWindPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceExteriorWindPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceRainLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceRainLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceRainLayerPlan-card';
var l = document.createElement('div');
l.className = 'ambienceRainLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceRainLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceRainLayerPlanPanel=function renderAmbienceRainLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceRainLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceRainLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceRainLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceRainLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceRainLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceCityTrafficPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceCityTrafficPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceCityTrafficPlan-card';
var l = document.createElement('div');
l.className = 'ambienceCityTrafficPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceCityTrafficPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceCityTrafficPlanPanel=function renderAmbienceCityTrafficPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceCityTrafficPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceCityTrafficPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceCityTrafficPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceCityTrafficPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceCityTrafficPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceNatureBirdPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceNatureBirdPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceNatureBirdPlan-card';
var l = document.createElement('div');
l.className = 'ambienceNatureBirdPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceNatureBirdPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceNatureBirdPlanPanel=function renderAmbienceNatureBirdPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceNatureBirdPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceNatureBirdPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceNatureBirdPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceNatureBirdPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceNatureBirdPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceInsectNightPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceInsectNightPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceInsectNightPlan-card';
var l = document.createElement('div');
l.className = 'ambienceInsectNightPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceInsectNightPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceInsectNightPlanPanel=function renderAmbienceInsectNightPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceInsectNightPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceInsectNightPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceInsectNightPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceInsectNightPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceInsectNightPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceWaterStreamPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceWaterStreamPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceWaterStreamPlan-card';
var l = document.createElement('div');
l.className = 'ambienceWaterStreamPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceWaterStreamPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceWaterStreamPlanPanel=function renderAmbienceWaterStreamPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceWaterStreamPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceWaterStreamPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceWaterStreamPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceWaterStreamPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceWaterStreamPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceOceanWavePlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceOceanWavePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceOceanWavePlan-card';
var l = document.createElement('div');
l.className = 'ambienceOceanWavePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceOceanWavePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceOceanWavePlanPanel=function renderAmbienceOceanWavePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceOceanWavePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceOceanWavePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceOceanWavePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceOceanWavePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceOceanWavePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceFireCracklePlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceFireCracklePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceFireCracklePlan-card';
var l = document.createElement('div');
l.className = 'ambienceFireCracklePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceFireCracklePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceFireCracklePlanPanel=function renderAmbienceFireCracklePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceFireCracklePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceFireCracklePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceFireCracklePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceFireCracklePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceFireCracklePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceCrowdWallaPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceCrowdWallaPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceCrowdWallaPlan-card';
var l = document.createElement('div');
l.className = 'ambienceCrowdWallaPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceCrowdWallaPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceCrowdWallaPlanPanel=function renderAmbienceCrowdWallaPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceCrowdWallaPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceCrowdWallaPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceCrowdWallaPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceCrowdWallaPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceCrowdWallaPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceMarketBustlePlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceMarketBustlePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceMarketBustlePlan-card';
var l = document.createElement('div');
l.className = 'ambienceMarketBustlePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceMarketBustlePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceMarketBustlePlanPanel=function renderAmbienceMarketBustlePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceMarketBustlePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceMarketBustlePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceMarketBustlePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceMarketBustlePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceMarketBustlePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceOfficeHumPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceOfficeHumPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceOfficeHumPlan-card';
var l = document.createElement('div');
l.className = 'ambienceOfficeHumPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceOfficeHumPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceOfficeHumPlanPanel=function renderAmbienceOfficeHumPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceOfficeHumPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceOfficeHumPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceOfficeHumPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceOfficeHumPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceOfficeHumPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceHospitalTonePlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceHospitalTonePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceHospitalTonePlan-card';
var l = document.createElement('div');
l.className = 'ambienceHospitalTonePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceHospitalTonePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceHospitalTonePlanPanel=function renderAmbienceHospitalTonePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceHospitalTonePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceHospitalTonePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceHospitalTonePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceHospitalTonePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceHospitalTonePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceSchoolYardPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceSchoolYardPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceSchoolYardPlan-card';
var l = document.createElement('div');
l.className = 'ambienceSchoolYardPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceSchoolYardPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceSchoolYardPlanPanel=function renderAmbienceSchoolYardPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceSchoolYardPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceSchoolYardPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceSchoolYardPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceSchoolYardPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceSchoolYardPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceFactoryMachinePlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceFactoryMachinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceFactoryMachinePlan-card';
var l = document.createElement('div');
l.className = 'ambienceFactoryMachinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceFactoryMachinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceFactoryMachinePlanPanel=function renderAmbienceFactoryMachinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceFactoryMachinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceFactoryMachinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceFactoryMachinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceFactoryMachinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceFactoryMachinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceAirportTerminalPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceAirportTerminalPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceAirportTerminalPlan-card';
var l = document.createElement('div');
l.className = 'ambienceAirportTerminalPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceAirportTerminalPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceAirportTerminalPlanPanel=function renderAmbienceAirportTerminalPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceAirportTerminalPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceAirportTerminalPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceAirportTerminalPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceAirportTerminalPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceAirportTerminalPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceTrainStationPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceTrainStationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceTrainStationPlan-card';
var l = document.createElement('div');
l.className = 'ambienceTrainStationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceTrainStationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceTrainStationPlanPanel=function renderAmbienceTrainStationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceTrainStationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceTrainStationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceTrainStationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceTrainStationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceTrainStationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceLoopSeamPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceLoopSeamPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceLoopSeamPlan-card';
var l = document.createElement('div');
l.className = 'ambienceLoopSeamPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceLoopSeamPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceLoopSeamPlanPanel=function renderAmbienceLoopSeamPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceLoopSeamPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceLoopSeamPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceLoopSeamPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceLoopSeamPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceLoopSeamPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceStereoWidthPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceStereoWidthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceStereoWidthPlan-card';
var l = document.createElement('div');
l.className = 'ambienceStereoWidthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceStereoWidthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceStereoWidthPlanPanel=function renderAmbienceStereoWidthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceStereoWidthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceStereoWidthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceStereoWidthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceStereoWidthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceStereoWidthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceLevelBandPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceLevelBandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceLevelBandPlan-card';
var l = document.createElement('div');
l.className = 'ambienceLevelBandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceLevelBandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceLevelBandPlanPanel=function renderAmbienceLevelBandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceLevelBandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceLevelBandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceLevelBandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceLevelBandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceLevelBandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceTransitionPlan-card';
var l = document.createElement('div');
l.className = 'ambienceTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceTransitionPlanPanel=function renderAmbienceTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceSilenceDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceSilenceDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceSilenceDesignPlan-card';
var l = document.createElement('div');
l.className = 'ambienceSilenceDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceSilenceDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceSilenceDesignPlanPanel=function renderAmbienceSilenceDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceSilenceDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceSilenceDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceSilenceDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceSilenceDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceSilenceDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ambienceArchiveBedPlanPanel", function(){
(function(){
var panel = document.getElementById('ambienceArchiveBedPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ambienceArchiveBedPlan-card';
var l = document.createElement('div');
l.className = 'ambienceArchiveBedPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ambienceArchiveBedPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAmbienceArchiveBedPlanPanel=function renderAmbienceArchiveBedPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ambienceArchiveBedPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ambienceArchiveBedPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ambienceArchiveBedPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ambienceArchiveBedPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ambienceArchiveBedPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundMotifDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('soundMotifDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundMotifDesignPlan-card';
var l = document.createElement('div');
l.className = 'soundMotifDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundMotifDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundMotifDesignPlanPanel=function renderSoundMotifDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundMotifDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundMotifDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundMotifDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundMotifDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundMotifDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundSignaturePlanPanel", function(){
(function(){
var panel = document.getElementById('soundSignaturePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundSignaturePlan-card';
var l = document.createElement('div');
l.className = 'soundSignaturePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundSignaturePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundSignaturePlanPanel=function renderSoundSignaturePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundSignaturePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundSignaturePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundSignaturePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundSignaturePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundSignaturePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundStingerDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('soundStingerDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundStingerDesignPlan-card';
var l = document.createElement('div');
l.className = 'soundStingerDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundStingerDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundStingerDesignPlanPanel=function renderSoundStingerDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundStingerDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundStingerDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundStingerDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundStingerDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundStingerDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundRiserBuildPlanPanel", function(){
(function(){
var panel = document.getElementById('soundRiserBuildPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundRiserBuildPlan-card';
var l = document.createElement('div');
l.className = 'soundRiserBuildPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundRiserBuildPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundRiserBuildPlanPanel=function renderSoundRiserBuildPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundRiserBuildPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundRiserBuildPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundRiserBuildPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundRiserBuildPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundRiserBuildPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundDropImpactPlanPanel", function(){
(function(){
var panel = document.getElementById('soundDropImpactPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundDropImpactPlan-card';
var l = document.createElement('div');
l.className = 'soundDropImpactPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundDropImpactPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundDropImpactPlanPanel=function renderSoundDropImpactPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundDropImpactPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundDropImpactPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundDropImpactPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundDropImpactPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundDropImpactPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundSubBassHitPlanPanel", function(){
(function(){
var panel = document.getElementById('soundSubBassHitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundSubBassHitPlan-card';
var l = document.createElement('div');
l.className = 'soundSubBassHitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundSubBassHitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundSubBassHitPlanPanel=function renderSoundSubBassHitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundSubBassHitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundSubBassHitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundSubBassHitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundSubBassHitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundSubBassHitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundWhooshDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('soundWhooshDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundWhooshDesignPlan-card';
var l = document.createElement('div');
l.className = 'soundWhooshDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundWhooshDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundWhooshDesignPlanPanel=function renderSoundWhooshDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundWhooshDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundWhooshDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundWhooshDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundWhooshDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundWhooshDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundReverseSwellPlanPanel", function(){
(function(){
var panel = document.getElementById('soundReverseSwellPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundReverseSwellPlan-card';
var l = document.createElement('div');
l.className = 'soundReverseSwellPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundReverseSwellPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundReverseSwellPlanPanel=function renderSoundReverseSwellPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundReverseSwellPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundReverseSwellPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundReverseSwellPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundReverseSwellPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundReverseSwellPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundPitchShiftPlanPanel", function(){
(function(){
var panel = document.getElementById('soundPitchShiftPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundPitchShiftPlan-card';
var l = document.createElement('div');
l.className = 'soundPitchShiftPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundPitchShiftPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundPitchShiftPlanPanel=function renderSoundPitchShiftPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundPitchShiftPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundPitchShiftPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundPitchShiftPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundPitchShiftPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundPitchShiftPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundTimeStretchPlanPanel", function(){
(function(){
var panel = document.getElementById('soundTimeStretchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundTimeStretchPlan-card';
var l = document.createElement('div');
l.className = 'soundTimeStretchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundTimeStretchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundTimeStretchPlanPanel=function renderSoundTimeStretchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundTimeStretchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundTimeStretchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundTimeStretchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundTimeStretchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundTimeStretchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundGranularTexturePlanPanel", function(){
(function(){
var panel = document.getElementById('soundGranularTexturePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundGranularTexturePlan-card';
var l = document.createElement('div');
l.className = 'soundGranularTexturePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundGranularTexturePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundGranularTexturePlanPanel=function renderSoundGranularTexturePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundGranularTexturePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundGranularTexturePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundGranularTexturePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundGranularTexturePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundGranularTexturePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundConvolutionSpacePlanPanel", function(){
(function(){
var panel = document.getElementById('soundConvolutionSpacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundConvolutionSpacePlan-card';
var l = document.createElement('div');
l.className = 'soundConvolutionSpacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundConvolutionSpacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundConvolutionSpacePlanPanel=function renderSoundConvolutionSpacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundConvolutionSpacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundConvolutionSpacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundConvolutionSpacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundConvolutionSpacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundConvolutionSpacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundSpectralFreezePlanPanel", function(){
(function(){
var panel = document.getElementById('soundSpectralFreezePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundSpectralFreezePlan-card';
var l = document.createElement('div');
l.className = 'soundSpectralFreezePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundSpectralFreezePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundSpectralFreezePlanPanel=function renderSoundSpectralFreezePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundSpectralFreezePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundSpectralFreezePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundSpectralFreezePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundSpectralFreezePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundSpectralFreezePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundLayerCountPlanPanel", function(){
(function(){
var panel = document.getElementById('soundLayerCountPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundLayerCountPlan-card';
var l = document.createElement('div');
l.className = 'soundLayerCountPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundLayerCountPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundLayerCountPlanPanel=function renderSoundLayerCountPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundLayerCountPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundLayerCountPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundLayerCountPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundLayerCountPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundLayerCountPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundFrequencySlotPlanPanel", function(){
(function(){
var panel = document.getElementById('soundFrequencySlotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundFrequencySlotPlan-card';
var l = document.createElement('div');
l.className = 'soundFrequencySlotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundFrequencySlotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundFrequencySlotPlanPanel=function renderSoundFrequencySlotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundFrequencySlotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundFrequencySlotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundFrequencySlotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundFrequencySlotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundFrequencySlotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundDynamicRangePlanPanel", function(){
(function(){
var panel = document.getElementById('soundDynamicRangePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundDynamicRangePlan-card';
var l = document.createElement('div');
l.className = 'soundDynamicRangePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundDynamicRangePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundDynamicRangePlanPanel=function renderSoundDynamicRangePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundDynamicRangePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundDynamicRangePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundDynamicRangePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundDynamicRangePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundDynamicRangePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundSilenceBeforeHitPlanPanel", function(){
(function(){
var panel = document.getElementById('soundSilenceBeforeHitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundSilenceBeforeHitPlan-card';
var l = document.createElement('div');
l.className = 'soundSilenceBeforeHitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundSilenceBeforeHitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundSilenceBeforeHitPlanPanel=function renderSoundSilenceBeforeHitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundSilenceBeforeHitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundSilenceBeforeHitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundSilenceBeforeHitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundSilenceBeforeHitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundSilenceBeforeHitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundComedyTimingPlanPanel", function(){
(function(){
var panel = document.getElementById('soundComedyTimingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundComedyTimingPlan-card';
var l = document.createElement('div');
l.className = 'soundComedyTimingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundComedyTimingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundComedyTimingPlanPanel=function renderSoundComedyTimingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundComedyTimingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundComedyTimingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundComedyTimingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundComedyTimingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundComedyTimingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundHorrorDronePlanPanel", function(){
(function(){
var panel = document.getElementById('soundHorrorDronePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundHorrorDronePlan-card';
var l = document.createElement('div');
l.className = 'soundHorrorDronePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundHorrorDronePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundHorrorDronePlanPanel=function renderSoundHorrorDronePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundHorrorDronePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundHorrorDronePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundHorrorDronePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundHorrorDronePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundHorrorDronePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundUiFeedbackPlanPanel", function(){
(function(){
var panel = document.getElementById('soundUiFeedbackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundUiFeedbackPlan-card';
var l = document.createElement('div');
l.className = 'soundUiFeedbackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundUiFeedbackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundUiFeedbackPlanPanel=function renderSoundUiFeedbackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundUiFeedbackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundUiFeedbackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundUiFeedbackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundUiFeedbackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundUiFeedbackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundNotificationTonePlanPanel", function(){
(function(){
var panel = document.getElementById('soundNotificationTonePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundNotificationTonePlan-card';
var l = document.createElement('div');
l.className = 'soundNotificationTonePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundNotificationTonePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundNotificationTonePlanPanel=function renderSoundNotificationTonePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundNotificationTonePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundNotificationTonePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundNotificationTonePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundNotificationTonePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundNotificationTonePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundMixPriorityPlanPanel", function(){
(function(){
var panel = document.getElementById('soundMixPriorityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundMixPriorityPlan-card';
var l = document.createElement('div');
l.className = 'soundMixPriorityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundMixPriorityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundMixPriorityPlanPanel=function renderSoundMixPriorityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundMixPriorityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundMixPriorityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundMixPriorityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundMixPriorityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundMixPriorityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundDesignArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('soundDesignArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundDesignArchivePlan-card';
var l = document.createElement('div');
l.className = 'soundDesignArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundDesignArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundDesignArchivePlanPanel=function renderSoundDesignArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundDesignArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundDesignArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundDesignArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundDesignArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundDesignArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('soundFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'soundFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundFinalComparePlanPanel=function renderSoundFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreThemeMotifPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreThemeMotifPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreThemeMotifPlan-card';
var l = document.createElement('div');
l.className = 'scoreThemeMotifPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreThemeMotifPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreThemeMotifPlanPanel=function renderScoreThemeMotifPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreThemeMotifPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreThemeMotifPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreThemeMotifPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreThemeMotifPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreThemeMotifPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreHarmonyPalettePlanPanel", function(){
(function(){
var panel = document.getElementById('scoreHarmonyPalettePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreHarmonyPalettePlan-card';
var l = document.createElement('div');
l.className = 'scoreHarmonyPalettePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreHarmonyPalettePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreHarmonyPalettePlanPanel=function renderScoreHarmonyPalettePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreHarmonyPalettePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreHarmonyPalettePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreHarmonyPalettePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreHarmonyPalettePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreHarmonyPalettePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreOrchestrationPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreOrchestrationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreOrchestrationPlan-card';
var l = document.createElement('div');
l.className = 'scoreOrchestrationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreOrchestrationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreOrchestrationPlanPanel=function renderScoreOrchestrationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreOrchestrationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreOrchestrationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreOrchestrationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreOrchestrationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreOrchestrationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreRhythmPatternPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreRhythmPatternPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreRhythmPatternPlan-card';
var l = document.createElement('div');
l.className = 'scoreRhythmPatternPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreRhythmPatternPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreRhythmPatternPlanPanel=function renderScoreRhythmPatternPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreRhythmPatternPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreRhythmPatternPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreRhythmPatternPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreRhythmPatternPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreRhythmPatternPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreEmotionArcPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreEmotionArcPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreEmotionArcPlan-card';
var l = document.createElement('div');
l.className = 'scoreEmotionArcPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreEmotionArcPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreEmotionArcPlanPanel=function renderScoreEmotionArcPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreEmotionArcPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreEmotionArcPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreEmotionArcPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreEmotionArcPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreEmotionArcPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreTransitionCuePlanPanel", function(){
(function(){
var panel = document.getElementById('scoreTransitionCuePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreTransitionCuePlan-card';
var l = document.createElement('div');
l.className = 'scoreTransitionCuePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreTransitionCuePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreTransitionCuePlanPanel=function renderScoreTransitionCuePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreTransitionCuePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreTransitionCuePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreTransitionCuePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreTransitionCuePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreTransitionCuePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreHitPointPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreHitPointPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreHitPointPlan-card';
var l = document.createElement('div');
l.className = 'scoreHitPointPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreHitPointPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreHitPointPlanPanel=function renderScoreHitPointPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreHitPointPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreHitPointPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreHitPointPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreHitPointPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreHitPointPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreSilenceSpacePlanPanel", function(){
(function(){
var panel = document.getElementById('scoreSilenceSpacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreSilenceSpacePlan-card';
var l = document.createElement('div');
l.className = 'scoreSilenceSpacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreSilenceSpacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreSilenceSpacePlanPanel=function renderScoreSilenceSpacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreSilenceSpacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreSilenceSpacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreSilenceSpacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreSilenceSpacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreSilenceSpacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreVariationPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreVariationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreVariationPlan-card';
var l = document.createElement('div');
l.className = 'scoreVariationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreVariationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreVariationPlanPanel=function renderScoreVariationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreVariationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreVariationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreVariationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreVariationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreVariationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreCounterpointPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreCounterpointPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreCounterpointPlan-card';
var l = document.createElement('div');
l.className = 'scoreCounterpointPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreCounterpointPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreCounterpointPlanPanel=function renderScoreCounterpointPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreCounterpointPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreCounterpointPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreCounterpointPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreCounterpointPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreCounterpointPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreTimbreBoardPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreTimbreBoardPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreTimbreBoardPlan-card';
var l = document.createElement('div');
l.className = 'scoreTimbreBoardPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreTimbreBoardPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreTimbreBoardPlanPanel=function renderScoreTimbreBoardPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreTimbreBoardPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreTimbreBoardPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreTimbreBoardPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreTimbreBoardPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreTimbreBoardPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreSynthPatchPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreSynthPatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreSynthPatchPlan-card';
var l = document.createElement('div');
l.className = 'scoreSynthPatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreSynthPatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreSynthPatchPlanPanel=function renderScoreSynthPatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreSynthPatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreSynthPatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreSynthPatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreSynthPatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreSynthPatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreSampleLicensePlanPanel", function(){
(function(){
var panel = document.getElementById('scoreSampleLicensePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreSampleLicensePlan-card';
var l = document.createElement('div');
l.className = 'scoreSampleLicensePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreSampleLicensePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreSampleLicensePlanPanel=function renderScoreSampleLicensePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreSampleLicensePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreSampleLicensePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreSampleLicensePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreSampleLicensePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreSampleLicensePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreLiveInstrumentPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreLiveInstrumentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreLiveInstrumentPlan-card';
var l = document.createElement('div');
l.className = 'scoreLiveInstrumentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreLiveInstrumentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreLiveInstrumentPlanPanel=function renderScoreLiveInstrumentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreLiveInstrumentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreLiveInstrumentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreLiveInstrumentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreLiveInstrumentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreLiveInstrumentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreStudioSessionPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreStudioSessionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreStudioSessionPlan-card';
var l = document.createElement('div');
l.className = 'scoreStudioSessionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreStudioSessionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreStudioSessionPlanPanel=function renderScoreStudioSessionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreStudioSessionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreStudioSessionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreStudioSessionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreStudioSessionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreStudioSessionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreConductorTempoPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreConductorTempoPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreConductorTempoPlan-card';
var l = document.createElement('div');
l.className = 'scoreConductorTempoPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreConductorTempoPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreConductorTempoPlanPanel=function renderScoreConductorTempoPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreConductorTempoPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreConductorTempoPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreConductorTempoPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreConductorTempoPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreConductorTempoPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreSheetMusicPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreSheetMusicPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreSheetMusicPlan-card';
var l = document.createElement('div');
l.className = 'scoreSheetMusicPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreSheetMusicPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreSheetMusicPlanPanel=function renderScoreSheetMusicPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreSheetMusicPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreSheetMusicPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreSheetMusicPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreSheetMusicPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreSheetMusicPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreStemSplitPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreStemSplitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreStemSplitPlan-card';
var l = document.createElement('div');
l.className = 'scoreStemSplitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreStemSplitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreStemSplitPlanPanel=function renderScoreStemSplitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreStemSplitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreStemSplitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreStemSplitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreStemSplitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreStemSplitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreCueSheetDetailPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreCueSheetDetailPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreCueSheetDetailPlan-card';
var l = document.createElement('div');
l.className = 'scoreCueSheetDetailPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreCueSheetDetailPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreCueSheetDetailPlanPanel=function renderScoreCueSheetDetailPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreCueSheetDetailPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreCueSheetDetailPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreCueSheetDetailPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreCueSheetDetailPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreCueSheetDetailPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreRevisionRoundPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreRevisionRoundPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreRevisionRoundPlan-card';
var l = document.createElement('div');
l.className = 'scoreRevisionRoundPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreRevisionRoundPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreRevisionRoundPlanPanel=function renderScoreRevisionRoundPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreRevisionRoundPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreRevisionRoundPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreRevisionRoundPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreRevisionRoundPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreRevisionRoundPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreRightsClearancePlanPanel", function(){
(function(){
var panel = document.getElementById('scoreRightsClearancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreRightsClearancePlan-card';
var l = document.createElement('div');
l.className = 'scoreRightsClearancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreRightsClearancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreRightsClearancePlanPanel=function renderScoreRightsClearancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreRightsClearancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreRightsClearancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreRightsClearancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreRightsClearancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreRightsClearancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreArchiveSessionPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreArchiveSessionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreArchiveSessionPlan-card';
var l = document.createElement('div');
l.className = 'scoreArchiveSessionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreArchiveSessionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreArchiveSessionPlanPanel=function renderScoreArchiveSessionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreArchiveSessionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreArchiveSessionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreArchiveSessionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreArchiveSessionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreArchiveSessionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreAcceptanceReportPlanPanel", function(){
(function(){
var panel = document.getElementById('scoreAcceptanceReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreAcceptanceReportPlan-card';
var l = document.createElement('div');
l.className = 'scoreAcceptanceReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreAcceptanceReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreAcceptanceReportPlanPanel=function renderScoreAcceptanceReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreAcceptanceReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreAcceptanceReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreAcceptanceReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreAcceptanceReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreAcceptanceReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('scoreFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'scoreFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreFinalComparePlanPanel=function renderScoreFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixGainStagingPlanPanel", function(){
(function(){
var panel = document.getElementById('mixGainStagingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixGainStagingPlan-card';
var l = document.createElement('div');
l.className = 'mixGainStagingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixGainStagingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixGainStagingPlanPanel=function renderMixGainStagingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixGainStagingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixGainStagingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixGainStagingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixGainStagingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixGainStagingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixEqBalancePlanPanel", function(){
(function(){
var panel = document.getElementById('mixEqBalancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixEqBalancePlan-card';
var l = document.createElement('div');
l.className = 'mixEqBalancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixEqBalancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixEqBalancePlanPanel=function renderMixEqBalancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixEqBalancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixEqBalancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixEqBalancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixEqBalancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixEqBalancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixCompressionPlanPanel", function(){
(function(){
var panel = document.getElementById('mixCompressionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixCompressionPlan-card';
var l = document.createElement('div');
l.className = 'mixCompressionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixCompressionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixCompressionPlanPanel=function renderMixCompressionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixCompressionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixCompressionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixCompressionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixCompressionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixCompressionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixNoiseGatePlanPanel", function(){
(function(){
var panel = document.getElementById('mixNoiseGatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixNoiseGatePlan-card';
var l = document.createElement('div');
l.className = 'mixNoiseGatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixNoiseGatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixNoiseGatePlanPanel=function renderMixNoiseGatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixNoiseGatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixNoiseGatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixNoiseGatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixNoiseGatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixNoiseGatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixReverbSpacePlanPanel", function(){
(function(){
var panel = document.getElementById('mixReverbSpacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixReverbSpacePlan-card';
var l = document.createElement('div');
l.className = 'mixReverbSpacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixReverbSpacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixReverbSpacePlanPanel=function renderMixReverbSpacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixReverbSpacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixReverbSpacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixReverbSpacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixReverbSpacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixReverbSpacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixDelayEchoPlanPanel", function(){
(function(){
var panel = document.getElementById('mixDelayEchoPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixDelayEchoPlan-card';
var l = document.createElement('div');
l.className = 'mixDelayEchoPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixDelayEchoPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixDelayEchoPlanPanel=function renderMixDelayEchoPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixDelayEchoPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixDelayEchoPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixDelayEchoPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixDelayEchoPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixDelayEchoPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixPanoramaPlanPanel", function(){
(function(){
var panel = document.getElementById('mixPanoramaPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixPanoramaPlan-card';
var l = document.createElement('div');
l.className = 'mixPanoramaPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixPanoramaPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixPanoramaPlanPanel=function renderMixPanoramaPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixPanoramaPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixPanoramaPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixPanoramaPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixPanoramaPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixPanoramaPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixAutomationPlanPanel", function(){
(function(){
var panel = document.getElementById('mixAutomationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixAutomationPlan-card';
var l = document.createElement('div');
l.className = 'mixAutomationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixAutomationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixAutomationPlanPanel=function renderMixAutomationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixAutomationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixAutomationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixAutomationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixAutomationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixAutomationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixSidechainDuckPlanPanel", function(){
(function(){
var panel = document.getElementById('mixSidechainDuckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixSidechainDuckPlan-card';
var l = document.createElement('div');
l.className = 'mixSidechainDuckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixSidechainDuckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixSidechainDuckPlanPanel=function renderMixSidechainDuckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixSidechainDuckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixSidechainDuckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixSidechainDuckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixSidechainDuckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixSidechainDuckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixDialoguePriorityPlanPanel", function(){
(function(){
var panel = document.getElementById('mixDialoguePriorityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixDialoguePriorityPlan-card';
var l = document.createElement('div');
l.className = 'mixDialoguePriorityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixDialoguePriorityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixDialoguePriorityPlanPanel=function renderMixDialoguePriorityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixDialoguePriorityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixDialoguePriorityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixDialoguePriorityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixDialoguePriorityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixDialoguePriorityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixMusicDuckPlanPanel", function(){
(function(){
var panel = document.getElementById('mixMusicDuckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixMusicDuckPlan-card';
var l = document.createElement('div');
l.className = 'mixMusicDuckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixMusicDuckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixMusicDuckPlanPanel=function renderMixMusicDuckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixMusicDuckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixMusicDuckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixMusicDuckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixMusicDuckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixMusicDuckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixFoleyLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('mixFoleyLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixFoleyLayerPlan-card';
var l = document.createElement('div');
l.className = 'mixFoleyLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixFoleyLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixFoleyLayerPlanPanel=function renderMixFoleyLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixFoleyLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixFoleyLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixFoleyLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixFoleyLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixFoleyLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixAmbienceLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('mixAmbienceLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixAmbienceLayerPlan-card';
var l = document.createElement('div');
l.className = 'mixAmbienceLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixAmbienceLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixAmbienceLayerPlanPanel=function renderMixAmbienceLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixAmbienceLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixAmbienceLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixAmbienceLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixAmbienceLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixAmbienceLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixLowEndPlanPanel", function(){
(function(){
var panel = document.getElementById('mixLowEndPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixLowEndPlan-card';
var l = document.createElement('div');
l.className = 'mixLowEndPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixLowEndPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixLowEndPlanPanel=function renderMixLowEndPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixLowEndPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixLowEndPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixLowEndPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixLowEndPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixLowEndPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixPhaseCoherencePlanPanel", function(){
(function(){
var panel = document.getElementById('mixPhaseCoherencePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixPhaseCoherencePlan-card';
var l = document.createElement('div');
l.className = 'mixPhaseCoherencePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixPhaseCoherencePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixPhaseCoherencePlanPanel=function renderMixPhaseCoherencePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixPhaseCoherencePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixPhaseCoherencePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixPhaseCoherencePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixPhaseCoherencePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixPhaseCoherencePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixMonoCompatPlanPanel", function(){
(function(){
var panel = document.getElementById('mixMonoCompatPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixMonoCompatPlan-card';
var l = document.createElement('div');
l.className = 'mixMonoCompatPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixMonoCompatPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixMonoCompatPlanPanel=function renderMixMonoCompatPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixMonoCompatPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixMonoCompatPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixMonoCompatPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixMonoCompatPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixMonoCompatPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixLoudnessTargetPlanPanel", function(){
(function(){
var panel = document.getElementById('mixLoudnessTargetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixLoudnessTargetPlan-card';
var l = document.createElement('div');
l.className = 'mixLoudnessTargetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixLoudnessTargetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixLoudnessTargetPlanPanel=function renderMixLoudnessTargetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixLoudnessTargetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixLoudnessTargetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixLoudnessTargetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixLoudnessTargetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixLoudnessTargetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixTruePeakPlanPanel", function(){
(function(){
var panel = document.getElementById('mixTruePeakPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixTruePeakPlan-card';
var l = document.createElement('div');
l.className = 'mixTruePeakPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixTruePeakPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixTruePeakPlanPanel=function renderMixTruePeakPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixTruePeakPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixTruePeakPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixTruePeakPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixTruePeakPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixTruePeakPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixReferenceTrackPlanPanel", function(){
(function(){
var panel = document.getElementById('mixReferenceTrackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixReferenceTrackPlan-card';
var l = document.createElement('div');
l.className = 'mixReferenceTrackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixReferenceTrackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixReferenceTrackPlanPanel=function renderMixReferenceTrackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixReferenceTrackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixReferenceTrackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixReferenceTrackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixReferenceTrackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixReferenceTrackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixVersionComparePlanPanel", function(){
(function(){
var panel = document.getElementById('mixVersionComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixVersionComparePlan-card';
var l = document.createElement('div');
l.className = 'mixVersionComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixVersionComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixVersionComparePlanPanel=function renderMixVersionComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixVersionComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixVersionComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixVersionComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixVersionComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixVersionComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixExportCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('mixExportCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixExportCheckPlan-card';
var l = document.createElement('div');
l.className = 'mixExportCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixExportCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixExportCheckPlanPanel=function renderMixExportCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixExportCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixExportCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixExportCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixExportCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixExportCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixSessionArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('mixSessionArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixSessionArchivePlan-card';
var l = document.createElement('div');
l.className = 'mixSessionArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixSessionArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixSessionArchivePlanPanel=function renderMixSessionArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixSessionArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixSessionArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixSessionArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixSessionArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixSessionArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixAcceptanceReportPlanPanel", function(){
(function(){
var panel = document.getElementById('mixAcceptanceReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixAcceptanceReportPlan-card';
var l = document.createElement('div');
l.className = 'mixAcceptanceReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixAcceptanceReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixAcceptanceReportPlanPanel=function renderMixAcceptanceReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixAcceptanceReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixAcceptanceReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixAcceptanceReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixAcceptanceReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixAcceptanceReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('mixFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'mixFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixFinalComparePlanPanel=function renderMixFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masteringChainPlanPanel", function(){
(function(){
var panel = document.getElementById('masteringChainPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masteringChainPlan-card';
var l = document.createElement('div');
l.className = 'masteringChainPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masteringChainPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasteringChainPlanPanel=function renderMasteringChainPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masteringChainPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masteringChainPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masteringChainPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masteringChainPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masteringChainPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masteringLimiterPlanPanel", function(){
(function(){
var panel = document.getElementById('masteringLimiterPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masteringLimiterPlan-card';
var l = document.createElement('div');
l.className = 'masteringLimiterPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masteringLimiterPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasteringLimiterPlanPanel=function renderMasteringLimiterPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masteringLimiterPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masteringLimiterPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masteringLimiterPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masteringLimiterPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masteringLimiterPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masteringLoudnessStandardPlanPanel", function(){
(function(){
var panel = document.getElementById('masteringLoudnessStandardPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masteringLoudnessStandardPlan-card';
var l = document.createElement('div');
l.className = 'masteringLoudnessStandardPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masteringLoudnessStandardPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasteringLoudnessStandardPlanPanel=function renderMasteringLoudnessStandardPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masteringLoudnessStandardPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masteringLoudnessStandardPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masteringLoudnessStandardPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masteringLoudnessStandardPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masteringLoudnessStandardPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masteringTruePeakPlanPanel", function(){
(function(){
var panel = document.getElementById('masteringTruePeakPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masteringTruePeakPlan-card';
var l = document.createElement('div');
l.className = 'masteringTruePeakPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masteringTruePeakPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasteringTruePeakPlanPanel=function renderMasteringTruePeakPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masteringTruePeakPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masteringTruePeakPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masteringTruePeakPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masteringTruePeakPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masteringTruePeakPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masteringSampleRatePlanPanel", function(){
(function(){
var panel = document.getElementById('masteringSampleRatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masteringSampleRatePlan-card';
var l = document.createElement('div');
l.className = 'masteringSampleRatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masteringSampleRatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasteringSampleRatePlanPanel=function renderMasteringSampleRatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masteringSampleRatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masteringSampleRatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masteringSampleRatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masteringSampleRatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masteringSampleRatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masteringBitDepthPlanPanel", function(){
(function(){
var panel = document.getElementById('masteringBitDepthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masteringBitDepthPlan-card';
var l = document.createElement('div');
l.className = 'masteringBitDepthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masteringBitDepthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasteringBitDepthPlanPanel=function renderMasteringBitDepthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masteringBitDepthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masteringBitDepthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masteringBitDepthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masteringBitDepthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masteringBitDepthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masteringDitherPlanPanel", function(){
(function(){
var panel = document.getElementById('masteringDitherPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masteringDitherPlan-card';
var l = document.createElement('div');
l.className = 'masteringDitherPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masteringDitherPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasteringDitherPlanPanel=function renderMasteringDitherPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masteringDitherPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masteringDitherPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masteringDitherPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masteringDitherPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masteringDitherPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masteringCodecCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('masteringCodecCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masteringCodecCheckPlan-card';
var l = document.createElement('div');
l.className = 'masteringCodecCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masteringCodecCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasteringCodecCheckPlanPanel=function renderMasteringCodecCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masteringCodecCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masteringCodecCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masteringCodecCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masteringCodecCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masteringCodecCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemNamingPlanPanel", function(){
(function(){
var panel = document.getElementById('stemNamingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemNamingPlan-card';
var l = document.createElement('div');
l.className = 'stemNamingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemNamingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemNamingPlanPanel=function renderStemNamingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemNamingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemNamingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemNamingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemNamingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemNamingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemFileSetPlanPanel", function(){
(function(){
var panel = document.getElementById('stemFileSetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemFileSetPlan-card';
var l = document.createElement('div');
l.className = 'stemFileSetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemFileSetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemFileSetPlanPanel=function renderStemFileSetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemFileSetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemFileSetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemFileSetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemFileSetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemFileSetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemNoDialoguePlanPanel", function(){
(function(){
var panel = document.getElementById('stemNoDialoguePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemNoDialoguePlan-card';
var l = document.createElement('div');
l.className = 'stemNoDialoguePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemNoDialoguePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemNoDialoguePlanPanel=function renderStemNoDialoguePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemNoDialoguePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemNoDialoguePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemNoDialoguePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemNoDialoguePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemNoDialoguePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemMusicOnlyPlanPanel", function(){
(function(){
var panel = document.getElementById('stemMusicOnlyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemMusicOnlyPlan-card';
var l = document.createElement('div');
l.className = 'stemMusicOnlyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemMusicOnlyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemMusicOnlyPlanPanel=function renderStemMusicOnlyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemMusicOnlyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemMusicOnlyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemMusicOnlyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemMusicOnlyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemMusicOnlyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemInternationalPlanPanel", function(){
(function(){
var panel = document.getElementById('stemInternationalPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemInternationalPlan-card';
var l = document.createElement('div');
l.className = 'stemInternationalPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemInternationalPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemInternationalPlanPanel=function renderStemInternationalPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemInternationalPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemInternationalPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemInternationalPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemInternationalPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemInternationalPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemTrailerVersionPlanPanel", function(){
(function(){
var panel = document.getElementById('stemTrailerVersionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemTrailerVersionPlan-card';
var l = document.createElement('div');
l.className = 'stemTrailerVersionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemTrailerVersionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemTrailerVersionPlanPanel=function renderStemTrailerVersionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemTrailerVersionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemTrailerVersionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemTrailerVersionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemTrailerVersionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemTrailerVersionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemStreamingVersionPlanPanel", function(){
(function(){
var panel = document.getElementById('stemStreamingVersionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemStreamingVersionPlan-card';
var l = document.createElement('div');
l.className = 'stemStreamingVersionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemStreamingVersionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemStreamingVersionPlanPanel=function renderStemStreamingVersionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemStreamingVersionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemStreamingVersionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemStreamingVersionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemStreamingVersionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemStreamingVersionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemCinemaVersionPlanPanel", function(){
(function(){
var panel = document.getElementById('stemCinemaVersionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemCinemaVersionPlan-card';
var l = document.createElement('div');
l.className = 'stemCinemaVersionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemCinemaVersionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemCinemaVersionPlanPanel=function renderStemCinemaVersionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemCinemaVersionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemCinemaVersionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemCinemaVersionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemCinemaVersionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemCinemaVersionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemTvVersionPlanPanel", function(){
(function(){
var panel = document.getElementById('stemTvVersionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemTvVersionPlan-card';
var l = document.createElement('div');
l.className = 'stemTvVersionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemTvVersionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemTvVersionPlanPanel=function renderStemTvVersionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemTvVersionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemTvVersionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemTvVersionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemTvVersionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemTvVersionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemRadioVersionPlanPanel", function(){
(function(){
var panel = document.getElementById('stemRadioVersionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemRadioVersionPlan-card';
var l = document.createElement('div');
l.className = 'stemRadioVersionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemRadioVersionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemRadioVersionPlanPanel=function renderStemRadioVersionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemRadioVersionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemRadioVersionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemRadioVersionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemRadioVersionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemRadioVersionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemAccessibilityVersionPlanPanel", function(){
(function(){
var panel = document.getElementById('stemAccessibilityVersionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemAccessibilityVersionPlan-card';
var l = document.createElement('div');
l.className = 'stemAccessibilityVersionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemAccessibilityVersionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemAccessibilityVersionPlanPanel=function renderStemAccessibilityVersionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemAccessibilityVersionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemAccessibilityVersionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemAccessibilityVersionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemAccessibilityVersionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemAccessibilityVersionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemMetadataPlanPanel", function(){
(function(){
var panel = document.getElementById('stemMetadataPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemMetadataPlan-card';
var l = document.createElement('div');
l.className = 'stemMetadataPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemMetadataPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemMetadataPlanPanel=function renderStemMetadataPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemMetadataPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemMetadataPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemMetadataPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemMetadataPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemMetadataPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemChecksumPlanPanel", function(){
(function(){
var panel = document.getElementById('stemChecksumPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemChecksumPlan-card';
var l = document.createElement('div');
l.className = 'stemChecksumPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemChecksumPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemChecksumPlanPanel=function renderStemChecksumPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemChecksumPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemChecksumPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemChecksumPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemChecksumPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemChecksumPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemArchivePackagePlanPanel", function(){
(function(){
var panel = document.getElementById('stemArchivePackagePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemArchivePackagePlan-card';
var l = document.createElement('div');
l.className = 'stemArchivePackagePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemArchivePackagePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemArchivePackagePlanPanel=function renderStemArchivePackagePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemArchivePackagePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemArchivePackagePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemArchivePackagePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemArchivePackagePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemArchivePackagePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemAcceptanceReportPlanPanel", function(){
(function(){
var panel = document.getElementById('stemAcceptanceReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemAcceptanceReportPlan-card';
var l = document.createElement('div');
l.className = 'stemAcceptanceReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemAcceptanceReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemAcceptanceReportPlanPanel=function renderStemAcceptanceReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemAcceptanceReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemAcceptanceReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemAcceptanceReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemAcceptanceReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemAcceptanceReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stemFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('stemFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stemFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'stemFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stemFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStemFinalComparePlanPanel=function renderStemFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stemFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stemFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stemFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stemFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stemFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamIngestQuartetPlanPanel", function(){
(function(){
var panel = document.getElementById('mamIngestQuartetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamIngestQuartetPlan-card';
var l = document.createElement('div');
l.className = 'mamIngestQuartetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamIngestQuartetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamIngestQuartetPlanPanel=function renderMamIngestQuartetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamIngestQuartetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamIngestQuartetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamIngestQuartetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamIngestQuartetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamIngestQuartetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamMetadataLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('mamMetadataLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamMetadataLayerPlan-card';
var l = document.createElement('div');
l.className = 'mamMetadataLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamMetadataLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamMetadataLayerPlanPanel=function renderMamMetadataLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamMetadataLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamMetadataLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamMetadataLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamMetadataLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamMetadataLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamLicenseExpiryPlanPanel", function(){
(function(){
var panel = document.getElementById('mamLicenseExpiryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamLicenseExpiryPlan-card';
var l = document.createElement('div');
l.className = 'mamLicenseExpiryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamLicenseExpiryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamLicenseExpiryPlanPanel=function renderMamLicenseExpiryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamLicenseExpiryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamLicenseExpiryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamLicenseExpiryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamLicenseExpiryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamLicenseExpiryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamProxyAlignPlanPanel", function(){
(function(){
var panel = document.getElementById('mamProxyAlignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamProxyAlignPlan-card';
var l = document.createElement('div');
l.className = 'mamProxyAlignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamProxyAlignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamProxyAlignPlanPanel=function renderMamProxyAlignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamProxyAlignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamProxyAlignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamProxyAlignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamProxyAlignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamProxyAlignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamConformMapPlanPanel", function(){
(function(){
var panel = document.getElementById('mamConformMapPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamConformMapPlan-card';
var l = document.createElement('div');
l.className = 'mamConformMapPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamConformMapPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamConformMapPlanPanel=function renderMamConformMapPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamConformMapPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamConformMapPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamConformMapPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamConformMapPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamConformMapPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamNamingDisciplinePlanPanel", function(){
(function(){
var panel = document.getElementById('mamNamingDisciplinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamNamingDisciplinePlan-card';
var l = document.createElement('div');
l.className = 'mamNamingDisciplinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamNamingDisciplinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamNamingDisciplinePlanPanel=function renderMamNamingDisciplinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamNamingDisciplinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamNamingDisciplinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamNamingDisciplinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamNamingDisciplinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamNamingDisciplinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamKeepListPlanPanel", function(){
(function(){
var panel = document.getElementById('mamKeepListPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamKeepListPlan-card';
var l = document.createElement('div');
l.className = 'mamKeepListPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamKeepListPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamKeepListPlanPanel=function renderMamKeepListPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamKeepListPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamKeepListPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamKeepListPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamKeepListPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamKeepListPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamBackup321PlanPanel", function(){
(function(){
var panel = document.getElementById('mamBackup321PlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamBackup321Plan-card';
var l = document.createElement('div');
l.className = 'mamBackup321Plan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamBackup321Plan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamBackup321PlanPanel=function renderMamBackup321PlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamBackup321PlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamBackup321PlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamBackup321PlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamBackup321Plan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamBackup321Plan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamSearchFacetPlanPanel", function(){
(function(){
var panel = document.getElementById('mamSearchFacetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamSearchFacetPlan-card';
var l = document.createElement('div');
l.className = 'mamSearchFacetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamSearchFacetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamSearchFacetPlanPanel=function renderMamSearchFacetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamSearchFacetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamSearchFacetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamSearchFacetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamSearchFacetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamSearchFacetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamThumbnailWallPlanPanel", function(){
(function(){
var panel = document.getElementById('mamThumbnailWallPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamThumbnailWallPlan-card';
var l = document.createElement('div');
l.className = 'mamThumbnailWallPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamThumbnailWallPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamThumbnailWallPlanPanel=function renderMamThumbnailWallPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamThumbnailWallPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamThumbnailWallPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamThumbnailWallPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamThumbnailWallPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamThumbnailWallPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamDuplicateDetectPlanPanel", function(){
(function(){
var panel = document.getElementById('mamDuplicateDetectPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamDuplicateDetectPlan-card';
var l = document.createElement('div');
l.className = 'mamDuplicateDetectPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamDuplicateDetectPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamDuplicateDetectPlanPanel=function renderMamDuplicateDetectPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamDuplicateDetectPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamDuplicateDetectPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamDuplicateDetectPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamDuplicateDetectPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamDuplicateDetectPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamVersionGraphPlanPanel", function(){
(function(){
var panel = document.getElementById('mamVersionGraphPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamVersionGraphPlan-card';
var l = document.createElement('div');
l.className = 'mamVersionGraphPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamVersionGraphPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamVersionGraphPlanPanel=function renderMamVersionGraphPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamVersionGraphPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamVersionGraphPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamVersionGraphPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamVersionGraphPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamVersionGraphPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamCheckoutLockPlanPanel", function(){
(function(){
var panel = document.getElementById('mamCheckoutLockPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamCheckoutLockPlan-card';
var l = document.createElement('div');
l.className = 'mamCheckoutLockPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamCheckoutLockPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamCheckoutLockPlanPanel=function renderMamCheckoutLockPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamCheckoutLockPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamCheckoutLockPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamCheckoutLockPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamCheckoutLockPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamCheckoutLockPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamAccessAuditPlanPanel", function(){
(function(){
var panel = document.getElementById('mamAccessAuditPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamAccessAuditPlan-card';
var l = document.createElement('div');
l.className = 'mamAccessAuditPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamAccessAuditPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamAccessAuditPlanPanel=function renderMamAccessAuditPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamAccessAuditPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamAccessAuditPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamAccessAuditPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamAccessAuditPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamAccessAuditPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamHotColdTierPlanPanel", function(){
(function(){
var panel = document.getElementById('mamHotColdTierPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamHotColdTierPlan-card';
var l = document.createElement('div');
l.className = 'mamHotColdTierPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamHotColdTierPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamHotColdTierPlanPanel=function renderMamHotColdTierPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamHotColdTierPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamHotColdTierPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamHotColdTierPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamHotColdTierPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamHotColdTierPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamRetentionPolicyPlanPanel", function(){
(function(){
var panel = document.getElementById('mamRetentionPolicyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamRetentionPolicyPlan-card';
var l = document.createElement('div');
l.className = 'mamRetentionPolicyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamRetentionPolicyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamRetentionPolicyPlanPanel=function renderMamRetentionPolicyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamRetentionPolicyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamRetentionPolicyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamRetentionPolicyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamRetentionPolicyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamRetentionPolicyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamProvenanceChainPlanPanel", function(){
(function(){
var panel = document.getElementById('mamProvenanceChainPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamProvenanceChainPlan-card';
var l = document.createElement('div');
l.className = 'mamProvenanceChainPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamProvenanceChainPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamProvenanceChainPlanPanel=function renderMamProvenanceChainPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamProvenanceChainPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamProvenanceChainPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamProvenanceChainPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamProvenanceChainPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamProvenanceChainPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamPublishGatePlanPanel", function(){
(function(){
var panel = document.getElementById('mamPublishGatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamPublishGatePlan-card';
var l = document.createElement('div');
l.className = 'mamPublishGatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamPublishGatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamPublishGatePlanPanel=function renderMamPublishGatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamPublishGatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamPublishGatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamPublishGatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamPublishGatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamPublishGatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamDependencyClosurePlanPanel", function(){
(function(){
var panel = document.getElementById('mamDependencyClosurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamDependencyClosurePlan-card';
var l = document.createElement('div');
l.className = 'mamDependencyClosurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamDependencyClosurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamDependencyClosurePlanPanel=function renderMamDependencyClosurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamDependencyClosurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamDependencyClosurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamDependencyClosurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamDependencyClosurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamDependencyClosurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamMergeConflictPlanPanel", function(){
(function(){
var panel = document.getElementById('mamMergeConflictPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamMergeConflictPlan-card';
var l = document.createElement('div');
l.className = 'mamMergeConflictPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamMergeConflictPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamMergeConflictPlanPanel=function renderMamMergeConflictPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamMergeConflictPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamMergeConflictPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamMergeConflictPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamMergeConflictPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamMergeConflictPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamNamingAuditPlanPanel", function(){
(function(){
var panel = document.getElementById('mamNamingAuditPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamNamingAuditPlan-card';
var l = document.createElement('div');
l.className = 'mamNamingAuditPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamNamingAuditPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamNamingAuditPlanPanel=function renderMamNamingAuditPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamNamingAuditPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamNamingAuditPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamNamingAuditPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamNamingAuditPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamNamingAuditPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamTokenGatePlanPanel", function(){
(function(){
var panel = document.getElementById('mamTokenGatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamTokenGatePlan-card';
var l = document.createElement('div');
l.className = 'mamTokenGatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamTokenGatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamTokenGatePlanPanel=function renderMamTokenGatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamTokenGatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamTokenGatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamTokenGatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamTokenGatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamTokenGatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamAcceptanceReportPlanPanel", function(){
(function(){
var panel = document.getElementById('mamAcceptanceReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamAcceptanceReportPlan-card';
var l = document.createElement('div');
l.className = 'mamAcceptanceReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamAcceptanceReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamAcceptanceReportPlanPanel=function renderMamAcceptanceReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamAcceptanceReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamAcceptanceReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamAcceptanceReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamAcceptanceReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamAcceptanceReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mamFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('mamFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mamFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'mamFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mamFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMamFinalComparePlanPanel=function renderMamFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mamFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mamFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mamFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mamFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mamFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeTranscodeLadderPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeTranscodeLadderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeTranscodeLadderPlan-card';
var l = document.createElement('div');
l.className = 'pipeTranscodeLadderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeTranscodeLadderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeTranscodeLadderPlanPanel=function renderPipeTranscodeLadderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeTranscodeLadderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeTranscodeLadderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeTranscodeLadderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeTranscodeLadderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeTranscodeLadderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeBitrateTierPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeBitrateTierPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeBitrateTierPlan-card';
var l = document.createElement('div');
l.className = 'pipeBitrateTierPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeBitrateTierPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeBitrateTierPlanPanel=function renderPipeBitrateTierPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeBitrateTierPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeBitrateTierPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeBitrateTierPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeBitrateTierPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeBitrateTierPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeColorConvertPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeColorConvertPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeColorConvertPlan-card';
var l = document.createElement('div');
l.className = 'pipeColorConvertPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeColorConvertPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeColorConvertPlanPanel=function renderPipeColorConvertPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeColorConvertPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeColorConvertPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeColorConvertPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeColorConvertPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeColorConvertPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeAudioResamplePlanPanel", function(){
(function(){
var panel = document.getElementById('pipeAudioResamplePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeAudioResamplePlan-card';
var l = document.createElement('div');
l.className = 'pipeAudioResamplePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeAudioResamplePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeAudioResamplePlanPanel=function renderPipeAudioResamplePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeAudioResamplePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeAudioResamplePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeAudioResamplePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeAudioResamplePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeAudioResamplePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeSubtitleBurnPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeSubtitleBurnPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeSubtitleBurnPlan-card';
var l = document.createElement('div');
l.className = 'pipeSubtitleBurnPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeSubtitleBurnPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeSubtitleBurnPlanPanel=function renderPipeSubtitleBurnPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeSubtitleBurnPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeSubtitleBurnPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeSubtitleBurnPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeSubtitleBurnPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeSubtitleBurnPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeWatermarkEmbedPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeWatermarkEmbedPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeWatermarkEmbedPlan-card';
var l = document.createElement('div');
l.className = 'pipeWatermarkEmbedPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeWatermarkEmbedPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeWatermarkEmbedPlanPanel=function renderPipeWatermarkEmbedPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeWatermarkEmbedPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeWatermarkEmbedPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeWatermarkEmbedPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeWatermarkEmbedPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeWatermarkEmbedPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeDrmPackagePlanPanel", function(){
(function(){
var panel = document.getElementById('pipeDrmPackagePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeDrmPackagePlan-card';
var l = document.createElement('div');
l.className = 'pipeDrmPackagePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeDrmPackagePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeDrmPackagePlanPanel=function renderPipeDrmPackagePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeDrmPackagePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeDrmPackagePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeDrmPackagePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeDrmPackagePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeDrmPackagePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeSegmentPackagePlanPanel", function(){
(function(){
var panel = document.getElementById('pipeSegmentPackagePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeSegmentPackagePlan-card';
var l = document.createElement('div');
l.className = 'pipeSegmentPackagePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeSegmentPackagePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeSegmentPackagePlanPanel=function renderPipeSegmentPackagePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeSegmentPackagePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeSegmentPackagePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeSegmentPackagePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeSegmentPackagePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeSegmentPackagePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeHlsLadderPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeHlsLadderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeHlsLadderPlan-card';
var l = document.createElement('div');
l.className = 'pipeHlsLadderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeHlsLadderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeHlsLadderPlanPanel=function renderPipeHlsLadderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeHlsLadderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeHlsLadderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeHlsLadderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeHlsLadderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeHlsLadderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeDashManifestPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeDashManifestPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeDashManifestPlan-card';
var l = document.createElement('div');
l.className = 'pipeDashManifestPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeDashManifestPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeDashManifestPlanPanel=function renderPipeDashManifestPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeDashManifestPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeDashManifestPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeDashManifestPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeDashManifestPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeDashManifestPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeManifestCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeManifestCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeManifestCheckPlan-card';
var l = document.createElement('div');
l.className = 'pipeManifestCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeManifestCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeManifestCheckPlanPanel=function renderPipeManifestCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeManifestCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeManifestCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeManifestCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeManifestCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeManifestCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeUploadResumePlanPanel", function(){
(function(){
var panel = document.getElementById('pipeUploadResumePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeUploadResumePlan-card';
var l = document.createElement('div');
l.className = 'pipeUploadResumePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeUploadResumePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeUploadResumePlanPanel=function renderPipeUploadResumePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeUploadResumePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeUploadResumePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeUploadResumePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeUploadResumePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeUploadResumePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipePlatformSpecPlanPanel", function(){
(function(){
var panel = document.getElementById('pipePlatformSpecPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipePlatformSpecPlan-card';
var l = document.createElement('div');
l.className = 'pipePlatformSpecPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipePlatformSpecPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipePlatformSpecPlanPanel=function renderPipePlatformSpecPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipePlatformSpecPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipePlatformSpecPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipePlatformSpecPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipePlatformSpecPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipePlatformSpecPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeLoudnessRecheckPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeLoudnessRecheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeLoudnessRecheckPlan-card';
var l = document.createElement('div');
l.className = 'pipeLoudnessRecheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeLoudnessRecheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeLoudnessRecheckPlanPanel=function renderPipeLoudnessRecheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeLoudnessRecheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeLoudnessRecheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeLoudnessRecheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeLoudnessRecheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeLoudnessRecheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipePeakRecheckPlanPanel", function(){
(function(){
var panel = document.getElementById('pipePeakRecheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipePeakRecheckPlan-card';
var l = document.createElement('div');
l.className = 'pipePeakRecheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipePeakRecheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipePeakRecheckPlanPanel=function renderPipePeakRecheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipePeakRecheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipePeakRecheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipePeakRecheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipePeakRecheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipePeakRecheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeFramerateConvertPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeFramerateConvertPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeFramerateConvertPlan-card';
var l = document.createElement('div');
l.className = 'pipeFramerateConvertPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeFramerateConvertPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeFramerateConvertPlanPanel=function renderPipeFramerateConvertPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeFramerateConvertPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeFramerateConvertPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeFramerateConvertPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeFramerateConvertPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeFramerateConvertPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeAspectAdaptPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeAspectAdaptPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeAspectAdaptPlan-card';
var l = document.createElement('div');
l.className = 'pipeAspectAdaptPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeAspectAdaptPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeAspectAdaptPlanPanel=function renderPipeAspectAdaptPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeAspectAdaptPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeAspectAdaptPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeAspectAdaptPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeAspectAdaptPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeAspectAdaptPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeMetadataInjectPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeMetadataInjectPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeMetadataInjectPlan-card';
var l = document.createElement('div');
l.className = 'pipeMetadataInjectPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeMetadataInjectPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeMetadataInjectPlanPanel=function renderPipeMetadataInjectPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeMetadataInjectPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeMetadataInjectPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeMetadataInjectPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeMetadataInjectPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeMetadataInjectPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeCoverFramePlanPanel", function(){
(function(){
var panel = document.getElementById('pipeCoverFramePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeCoverFramePlan-card';
var l = document.createElement('div');
l.className = 'pipeCoverFramePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeCoverFramePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeCoverFramePlanPanel=function renderPipeCoverFramePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeCoverFramePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeCoverFramePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeCoverFramePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeCoverFramePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeCoverFramePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipePreviewProxyPlanPanel", function(){
(function(){
var panel = document.getElementById('pipePreviewProxyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipePreviewProxyPlan-card';
var l = document.createElement('div');
l.className = 'pipePreviewProxyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipePreviewProxyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipePreviewProxyPlanPanel=function renderPipePreviewProxyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipePreviewProxyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipePreviewProxyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipePreviewProxyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipePreviewProxyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipePreviewProxyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeDeliveryReceiptPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeDeliveryReceiptPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeDeliveryReceiptPlan-card';
var l = document.createElement('div');
l.className = 'pipeDeliveryReceiptPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeDeliveryReceiptPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeDeliveryReceiptPlanPanel=function renderPipeDeliveryReceiptPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeDeliveryReceiptPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeDeliveryReceiptPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeDeliveryReceiptPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeDeliveryReceiptPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeDeliveryReceiptPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeFailureRetryPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeFailureRetryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeFailureRetryPlan-card';
var l = document.createElement('div');
l.className = 'pipeFailureRetryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeFailureRetryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeFailureRetryPlanPanel=function renderPipeFailureRetryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeFailureRetryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeFailureRetryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeFailureRetryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeFailureRetryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeFailureRetryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeAcceptanceReportPlanPanel", function(){
(function(){
var panel = document.getElementById('pipeAcceptanceReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeAcceptanceReportPlan-card';
var l = document.createElement('div');
l.className = 'pipeAcceptanceReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeAcceptanceReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeAcceptanceReportPlanPanel=function renderPipeAcceptanceReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeAcceptanceReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeAcceptanceReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeAcceptanceReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeAcceptanceReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeAcceptanceReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pipeFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('pipeFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pipeFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'pipeFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pipeFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPipeFinalComparePlanPanel=function renderPipeFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pipeFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pipeFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pipeFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pipeFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pipeFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabReviewLinkPlanPanel", function(){
(function(){
var panel = document.getElementById('collabReviewLinkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabReviewLinkPlan-card';
var l = document.createElement('div');
l.className = 'collabReviewLinkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabReviewLinkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabReviewLinkPlanPanel=function renderCollabReviewLinkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabReviewLinkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabReviewLinkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabReviewLinkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabReviewLinkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabReviewLinkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabAnnotationTimecodePlanPanel", function(){
(function(){
var panel = document.getElementById('collabAnnotationTimecodePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabAnnotationTimecodePlan-card';
var l = document.createElement('div');
l.className = 'collabAnnotationTimecodePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabAnnotationTimecodePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabAnnotationTimecodePlanPanel=function renderCollabAnnotationTimecodePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabAnnotationTimecodePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabAnnotationTimecodePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabAnnotationTimecodePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabAnnotationTimecodePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabAnnotationTimecodePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabVersionComparePlanPanel", function(){
(function(){
var panel = document.getElementById('collabVersionComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabVersionComparePlan-card';
var l = document.createElement('div');
l.className = 'collabVersionComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabVersionComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabVersionComparePlanPanel=function renderCollabVersionComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabVersionComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabVersionComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabVersionComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabVersionComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabVersionComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabApprovalFlowPlanPanel", function(){
(function(){
var panel = document.getElementById('collabApprovalFlowPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabApprovalFlowPlan-card';
var l = document.createElement('div');
l.className = 'collabApprovalFlowPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabApprovalFlowPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabApprovalFlowPlanPanel=function renderCollabApprovalFlowPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabApprovalFlowPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabApprovalFlowPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabApprovalFlowPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabApprovalFlowPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabApprovalFlowPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabFeedbackClassifyPlanPanel", function(){
(function(){
var panel = document.getElementById('collabFeedbackClassifyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabFeedbackClassifyPlan-card';
var l = document.createElement('div');
l.className = 'collabFeedbackClassifyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabFeedbackClassifyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabFeedbackClassifyPlanPanel=function renderCollabFeedbackClassifyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabFeedbackClassifyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabFeedbackClassifyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabFeedbackClassifyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabFeedbackClassifyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabFeedbackClassifyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabChangeOrderPlanPanel", function(){
(function(){
var panel = document.getElementById('collabChangeOrderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabChangeOrderPlan-card';
var l = document.createElement('div');
l.className = 'collabChangeOrderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabChangeOrderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabChangeOrderPlanPanel=function renderCollabChangeOrderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabChangeOrderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabChangeOrderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabChangeOrderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabChangeOrderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabChangeOrderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabRollbackPlanPanel", function(){
(function(){
var panel = document.getElementById('collabRollbackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabRollbackPlan-card';
var l = document.createElement('div');
l.className = 'collabRollbackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabRollbackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabRollbackPlanPanel=function renderCollabRollbackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabRollbackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabRollbackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabRollbackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabRollbackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabRollbackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabBranchMergePlanPanel", function(){
(function(){
var panel = document.getElementById('collabBranchMergePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabBranchMergePlan-card';
var l = document.createElement('div');
l.className = 'collabBranchMergePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabBranchMergePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabBranchMergePlanPanel=function renderCollabBranchMergePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabBranchMergePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabBranchMergePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabBranchMergePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabBranchMergePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabBranchMergePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabLockedSegmentPlanPanel", function(){
(function(){
var panel = document.getElementById('collabLockedSegmentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabLockedSegmentPlan-card';
var l = document.createElement('div');
l.className = 'collabLockedSegmentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabLockedSegmentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabLockedSegmentPlanPanel=function renderCollabLockedSegmentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabLockedSegmentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabLockedSegmentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabLockedSegmentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabLockedSegmentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabLockedSegmentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabWatermarkReviewPlanPanel", function(){
(function(){
var panel = document.getElementById('collabWatermarkReviewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabWatermarkReviewPlan-card';
var l = document.createElement('div');
l.className = 'collabWatermarkReviewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabWatermarkReviewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabWatermarkReviewPlanPanel=function renderCollabWatermarkReviewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabWatermarkReviewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabWatermarkReviewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabWatermarkReviewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabWatermarkReviewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabWatermarkReviewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabExternalLinkExpiryPlanPanel", function(){
(function(){
var panel = document.getElementById('collabExternalLinkExpiryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabExternalLinkExpiryPlan-card';
var l = document.createElement('div');
l.className = 'collabExternalLinkExpiryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabExternalLinkExpiryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabExternalLinkExpiryPlanPanel=function renderCollabExternalLinkExpiryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabExternalLinkExpiryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabExternalLinkExpiryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabExternalLinkExpiryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabExternalLinkExpiryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabExternalLinkExpiryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabPermissionTierPlanPanel", function(){
(function(){
var panel = document.getElementById('collabPermissionTierPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabPermissionTierPlan-card';
var l = document.createElement('div');
l.className = 'collabPermissionTierPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabPermissionTierPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabPermissionTierPlanPanel=function renderCollabPermissionTierPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabPermissionTierPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabPermissionTierPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabPermissionTierPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabPermissionTierPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabPermissionTierPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabNotifyThrottlePlanPanel", function(){
(function(){
var panel = document.getElementById('collabNotifyThrottlePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabNotifyThrottlePlan-card';
var l = document.createElement('div');
l.className = 'collabNotifyThrottlePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabNotifyThrottlePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabNotifyThrottlePlanPanel=function renderCollabNotifyThrottlePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabNotifyThrottlePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabNotifyThrottlePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabNotifyThrottlePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabNotifyThrottlePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabNotifyThrottlePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabOfflineReviewPlanPanel", function(){
(function(){
var panel = document.getElementById('collabOfflineReviewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabOfflineReviewPlan-card';
var l = document.createElement('div');
l.className = 'collabOfflineReviewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabOfflineReviewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabOfflineReviewPlanPanel=function renderCollabOfflineReviewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabOfflineReviewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabOfflineReviewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabOfflineReviewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabOfflineReviewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabOfflineReviewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabMobileReviewPlanPanel", function(){
(function(){
var panel = document.getElementById('collabMobileReviewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabMobileReviewPlan-card';
var l = document.createElement('div');
l.className = 'collabMobileReviewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabMobileReviewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabMobileReviewPlanPanel=function renderCollabMobileReviewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabMobileReviewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabMobileReviewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabMobileReviewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabMobileReviewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabMobileReviewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabComparePlaybackPlanPanel", function(){
(function(){
var panel = document.getElementById('collabComparePlaybackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabComparePlaybackPlan-card';
var l = document.createElement('div');
l.className = 'collabComparePlaybackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabComparePlaybackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabComparePlaybackPlanPanel=function renderCollabComparePlaybackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabComparePlaybackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabComparePlaybackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabComparePlaybackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabComparePlaybackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabComparePlaybackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabFrameAnnotationPlanPanel", function(){
(function(){
var panel = document.getElementById('collabFrameAnnotationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabFrameAnnotationPlan-card';
var l = document.createElement('div');
l.className = 'collabFrameAnnotationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabFrameAnnotationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabFrameAnnotationPlanPanel=function renderCollabFrameAnnotationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabFrameAnnotationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabFrameAnnotationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabFrameAnnotationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabFrameAnnotationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabFrameAnnotationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabAudioAnnotationPlanPanel", function(){
(function(){
var panel = document.getElementById('collabAudioAnnotationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabAudioAnnotationPlan-card';
var l = document.createElement('div');
l.className = 'collabAudioAnnotationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabAudioAnnotationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabAudioAnnotationPlanPanel=function renderCollabAudioAnnotationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabAudioAnnotationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabAudioAnnotationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabAudioAnnotationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabAudioAnnotationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabAudioAnnotationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabSubtitleAnnotationPlanPanel", function(){
(function(){
var panel = document.getElementById('collabSubtitleAnnotationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabSubtitleAnnotationPlan-card';
var l = document.createElement('div');
l.className = 'collabSubtitleAnnotationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabSubtitleAnnotationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabSubtitleAnnotationPlanPanel=function renderCollabSubtitleAnnotationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabSubtitleAnnotationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabSubtitleAnnotationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabSubtitleAnnotationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabSubtitleAnnotationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabSubtitleAnnotationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabDeliveryConfirmPlanPanel", function(){
(function(){
var panel = document.getElementById('collabDeliveryConfirmPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabDeliveryConfirmPlan-card';
var l = document.createElement('div');
l.className = 'collabDeliveryConfirmPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabDeliveryConfirmPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabDeliveryConfirmPlanPanel=function renderCollabDeliveryConfirmPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabDeliveryConfirmPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabDeliveryConfirmPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabDeliveryConfirmPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabDeliveryConfirmPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabDeliveryConfirmPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabArchiveReviewPlanPanel", function(){
(function(){
var panel = document.getElementById('collabArchiveReviewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabArchiveReviewPlan-card';
var l = document.createElement('div');
l.className = 'collabArchiveReviewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabArchiveReviewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabArchiveReviewPlanPanel=function renderCollabArchiveReviewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabArchiveReviewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabArchiveReviewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabArchiveReviewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabArchiveReviewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabArchiveReviewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabAuditLogPlanPanel", function(){
(function(){
var panel = document.getElementById('collabAuditLogPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabAuditLogPlan-card';
var l = document.createElement('div');
l.className = 'collabAuditLogPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabAuditLogPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabAuditLogPlanPanel=function renderCollabAuditLogPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabAuditLogPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabAuditLogPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabAuditLogPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabAuditLogPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabAuditLogPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabAcceptanceReportPlanPanel", function(){
(function(){
var panel = document.getElementById('collabAcceptanceReportPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabAcceptanceReportPlan-card';
var l = document.createElement('div');
l.className = 'collabAcceptanceReportPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabAcceptanceReportPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabAcceptanceReportPlanPanel=function renderCollabAcceptanceReportPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabAcceptanceReportPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabAcceptanceReportPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabAcceptanceReportPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabAcceptanceReportPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabAcceptanceReportPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collabFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('collabFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collabFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'collabFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collabFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollabFinalComparePlanPanel=function renderCollabFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collabFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collabFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collabFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collabFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collabFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("charParticleMorphPanel", function(){
(function(){
var panel = document.getElementById('charParticleMorphPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'charParticleMorph-card';
var l = document.createElement('div');
l.className = 'charParticleMorph-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'charParticleMorph-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCharParticleMorphPanel=function renderCharParticleMorphPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('charParticleMorphStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('charParticleMorphSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('charParticleMorphAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'charParticleMorph-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'charParticleMorph-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroUiCollagePanel", function(){
(function(){
var panel = document.getElementById('retroUiCollagePanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroUiCollage-card';
var l = document.createElement('div');
l.className = 'retroUiCollage-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroUiCollage-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroUiCollagePanel=function renderRetroUiCollagePanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroUiCollageStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroUiCollageSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroUiCollageAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroUiCollage-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroUiCollage-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("asciiRenderPanel", function(){
(function(){
var panel = document.getElementById('asciiRenderPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'asciiRender-card';
var l = document.createElement('div');
l.className = 'asciiRender-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'asciiRender-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAsciiRenderPanel=function renderAsciiRenderPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('asciiRenderStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('asciiRenderSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('asciiRenderAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'asciiRender-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'asciiRender-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("datamoshGlitchPanel", function(){
(function(){
var panel = document.getElementById('datamoshGlitchPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'datamoshGlitch-card';
var l = document.createElement('div');
l.className = 'datamoshGlitch-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'datamoshGlitch-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDatamoshGlitchPanel=function renderDatamoshGlitchPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('datamoshGlitchStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('datamoshGlitchSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('datamoshGlitchAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'datamoshGlitch-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'datamoshGlitch-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaOcclusionWhitespacePlanPanel", function(){
(function(){
var panel = document.getElementById('ideaOcclusionWhitespacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaOcclusionWhitespacePlan-card';
var l = document.createElement('div');
l.className = 'ideaOcclusionWhitespacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaOcclusionWhitespacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaOcclusionWhitespacePlanPanel=function renderIdeaOcclusionWhitespacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaOcclusionWhitespacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaOcclusionWhitespacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaOcclusionWhitespacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaOcclusionWhitespacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaOcclusionWhitespacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaOcclusionEyePlanPanel", function(){
(function(){
var panel = document.getElementById('ideaOcclusionEyePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaOcclusionEyePlan-card';
var l = document.createElement('div');
l.className = 'ideaOcclusionEyePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaOcclusionEyePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaOcclusionEyePlanPanel=function renderIdeaOcclusionEyePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaOcclusionEyePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaOcclusionEyePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaOcclusionEyePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaOcclusionEyePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaOcclusionEyePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaOcclusionCheekPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaOcclusionCheekPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaOcclusionCheekPlan-card';
var l = document.createElement('div');
l.className = 'ideaOcclusionCheekPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaOcclusionCheekPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaOcclusionCheekPlanPanel=function renderIdeaOcclusionCheekPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaOcclusionCheekPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaOcclusionCheekPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaOcclusionCheekPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaOcclusionCheekPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaOcclusionCheekPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaScaleContrastPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaScaleContrastPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaScaleContrastPlan-card';
var l = document.createElement('div');
l.className = 'ideaScaleContrastPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaScaleContrastPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaScaleContrastPlanPanel=function renderIdeaScaleContrastPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaScaleContrastPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaScaleContrastPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaScaleContrastPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaScaleContrastPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaScaleContrastPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaScaleClimbPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaScaleClimbPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaScaleClimbPlan-card';
var l = document.createElement('div');
l.className = 'ideaScaleClimbPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaScaleClimbPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaScaleClimbPlanPanel=function renderIdeaScaleClimbPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaScaleClimbPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaScaleClimbPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaScaleClimbPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaScaleClimbPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaScaleClimbPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaScaleBridgePlanPanel", function(){
(function(){
var panel = document.getElementById('ideaScaleBridgePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaScaleBridgePlan-card';
var l = document.createElement('div');
l.className = 'ideaScaleBridgePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaScaleBridgePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaScaleBridgePlanPanel=function renderIdeaScaleBridgePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaScaleBridgePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaScaleBridgePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaScaleBridgePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaScaleBridgePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaScaleBridgePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaScaleBoatPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaScaleBoatPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaScaleBoatPlan-card';
var l = document.createElement('div');
l.className = 'ideaScaleBoatPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaScaleBoatPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaScaleBoatPlanPanel=function renderIdeaScaleBoatPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaScaleBoatPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaScaleBoatPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaScaleBoatPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaScaleBoatPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaScaleBoatPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaTransplantPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaTransplantPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaTransplantPlan-card';
var l = document.createElement('div');
l.className = 'ideaTransplantPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaTransplantPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaTransplantPlanPanel=function renderIdeaTransplantPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaTransplantPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaTransplantPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaTransplantPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaTransplantPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaTransplantPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaTransplantLensPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaTransplantLensPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaTransplantLensPlan-card';
var l = document.createElement('div');
l.className = 'ideaTransplantLensPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaTransplantLensPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaTransplantLensPlanPanel=function renderIdeaTransplantLensPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaTransplantLensPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaTransplantLensPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaTransplantLensPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaTransplantLensPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaTransplantLensPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaTransplantClockPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaTransplantClockPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaTransplantClockPlan-card';
var l = document.createElement('div');
l.className = 'ideaTransplantClockPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaTransplantClockPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaTransplantClockPlanPanel=function renderIdeaTransplantClockPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaTransplantClockPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaTransplantClockPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaTransplantClockPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaTransplantClockPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaTransplantClockPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaTransplantHornPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaTransplantHornPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaTransplantHornPlan-card';
var l = document.createElement('div');
l.className = 'ideaTransplantHornPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaTransplantHornPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaTransplantHornPlanPanel=function renderIdeaTransplantHornPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaTransplantHornPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaTransplantHornPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaTransplantHornPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaTransplantHornPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaTransplantHornPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaIdentitySwapPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaIdentitySwapPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaIdentitySwapPlan-card';
var l = document.createElement('div');
l.className = 'ideaIdentitySwapPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaIdentitySwapPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaIdentitySwapPlanPanel=function renderIdeaIdentitySwapPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaIdentitySwapPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaIdentitySwapPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaIdentitySwapPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaIdentitySwapPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaIdentitySwapPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaIdentityBossPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaIdentityBossPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaIdentityBossPlan-card';
var l = document.createElement('div');
l.className = 'ideaIdentityBossPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaIdentityBossPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaIdentityBossPlanPanel=function renderIdeaIdentityBossPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaIdentityBossPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaIdentityBossPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaIdentityBossPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaIdentityBossPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaIdentityBossPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaIdentityRefereePlanPanel", function(){
(function(){
var panel = document.getElementById('ideaIdentityRefereePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaIdentityRefereePlan-card';
var l = document.createElement('div');
l.className = 'ideaIdentityRefereePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaIdentityRefereePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaIdentityRefereePlanPanel=function renderIdeaIdentityRefereePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaIdentityRefereePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaIdentityRefereePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaIdentityRefereePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaIdentityRefereePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaIdentityRefereePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaIdentityPilotPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaIdentityPilotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaIdentityPilotPlan-card';
var l = document.createElement('div');
l.className = 'ideaIdentityPilotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaIdentityPilotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaIdentityPilotPlanPanel=function renderIdeaIdentityPilotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaIdentityPilotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaIdentityPilotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaIdentityPilotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaIdentityPilotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaIdentityPilotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaUnusualViewPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaUnusualViewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaUnusualViewPlan-card';
var l = document.createElement('div');
l.className = 'ideaUnusualViewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaUnusualViewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaUnusualViewPlanPanel=function renderIdeaUnusualViewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaUnusualViewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaUnusualViewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaUnusualViewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaUnusualViewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaUnusualViewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaViewNetPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaViewNetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaViewNetPlan-card';
var l = document.createElement('div');
l.className = 'ideaViewNetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaViewNetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaViewNetPlanPanel=function renderIdeaViewNetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaViewNetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaViewNetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaViewNetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaViewNetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaViewNetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaViewWasherPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaViewWasherPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaViewWasherPlan-card';
var l = document.createElement('div');
l.className = 'ideaViewWasherPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaViewWasherPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaViewWasherPlanPanel=function renderIdeaViewWasherPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaViewWasherPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaViewWasherPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaViewWasherPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaViewWasherPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaViewWasherPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaViewMailboxPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaViewMailboxPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaViewMailboxPlan-card';
var l = document.createElement('div');
l.className = 'ideaViewMailboxPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaViewMailboxPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaViewMailboxPlanPanel=function renderIdeaViewMailboxPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaViewMailboxPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaViewMailboxPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaViewMailboxPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaViewMailboxPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaViewMailboxPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaVariableTemplatePlanPanel", function(){
(function(){
var panel = document.getElementById('ideaVariableTemplatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaVariableTemplatePlan-card';
var l = document.createElement('div');
l.className = 'ideaVariableTemplatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaVariableTemplatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaVariableTemplatePlanPanel=function renderIdeaVariableTemplatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaVariableTemplatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaVariableTemplatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaVariableTemplatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaVariableTemplatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaVariableTemplatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaPromptFourlinePlanPanel", function(){
(function(){
var panel = document.getElementById('ideaPromptFourlinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaPromptFourlinePlan-card';
var l = document.createElement('div');
l.className = 'ideaPromptFourlinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaPromptFourlinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaPromptFourlinePlanPanel=function renderIdeaPromptFourlinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaPromptFourlinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaPromptFourlinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaPromptFourlinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaPromptFourlinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaPromptFourlinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaThumbnailTestPlanPanel", function(){
(function(){
var panel = document.getElementById('ideaThumbnailTestPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaThumbnailTestPlan-card';
var l = document.createElement('div');
l.className = 'ideaThumbnailTestPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaThumbnailTestPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaThumbnailTestPlanPanel=function renderIdeaThumbnailTestPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaThumbnailTestPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaThumbnailTestPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaThumbnailTestPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaThumbnailTestPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaThumbnailTestPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaSketchDivergePlanPanel", function(){
(function(){
var panel = document.getElementById('ideaSketchDivergePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaSketchDivergePlan-card';
var l = document.createElement('div');
l.className = 'ideaSketchDivergePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaSketchDivergePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaSketchDivergePlanPanel=function renderIdeaSketchDivergePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaSketchDivergePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaSketchDivergePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaSketchDivergePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaSketchDivergePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaSketchDivergePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ideaFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('ideaFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ideaFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'ideaFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ideaFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdeaFinalComparePlanPanel=function renderIdeaFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ideaFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ideaFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ideaFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ideaFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ideaFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camPushInPlanPanel", function(){
(function(){
var panel = document.getElementById('camPushInPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camPushInPlan-card';
var l = document.createElement('div');
l.className = 'camPushInPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camPushInPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamPushInPlanPanel=function renderCamPushInPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camPushInPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camPushInPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camPushInPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camPushInPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camPushInPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camPullOutPlanPanel", function(){
(function(){
var panel = document.getElementById('camPullOutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camPullOutPlan-card';
var l = document.createElement('div');
l.className = 'camPullOutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camPullOutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamPullOutPlanPanel=function renderCamPullOutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camPullOutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camPullOutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camPullOutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camPullOutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camPullOutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camPanPlanPanel", function(){
(function(){
var panel = document.getElementById('camPanPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camPanPlan-card';
var l = document.createElement('div');
l.className = 'camPanPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camPanPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamPanPlanPanel=function renderCamPanPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camPanPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camPanPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camPanPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camPanPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camPanPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camTiltPlanPanel", function(){
(function(){
var panel = document.getElementById('camTiltPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camTiltPlan-card';
var l = document.createElement('div');
l.className = 'camTiltPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camTiltPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamTiltPlanPanel=function renderCamTiltPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camTiltPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camTiltPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camTiltPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camTiltPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camTiltPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camTruckPlanPanel", function(){
(function(){
var panel = document.getElementById('camTruckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camTruckPlan-card';
var l = document.createElement('div');
l.className = 'camTruckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camTruckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamTruckPlanPanel=function renderCamTruckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camTruckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camTruckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camTruckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camTruckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camTruckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camPedestalPlanPanel", function(){
(function(){
var panel = document.getElementById('camPedestalPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camPedestalPlan-card';
var l = document.createElement('div');
l.className = 'camPedestalPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camPedestalPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamPedestalPlanPanel=function renderCamPedestalPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camPedestalPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camPedestalPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camPedestalPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camPedestalPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camPedestalPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camDollyZoomPlanPanel", function(){
(function(){
var panel = document.getElementById('camDollyZoomPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camDollyZoomPlan-card';
var l = document.createElement('div');
l.className = 'camDollyZoomPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camDollyZoomPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamDollyZoomPlanPanel=function renderCamDollyZoomPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camDollyZoomPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camDollyZoomPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camDollyZoomPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camDollyZoomPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camDollyZoomPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camOrbitPlanPanel", function(){
(function(){
var panel = document.getElementById('camOrbitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camOrbitPlan-card';
var l = document.createElement('div');
l.className = 'camOrbitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camOrbitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamOrbitPlanPanel=function renderCamOrbitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camOrbitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camOrbitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camOrbitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camOrbitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camOrbitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camArcPlanPanel", function(){
(function(){
var panel = document.getElementById('camArcPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camArcPlan-card';
var l = document.createElement('div');
l.className = 'camArcPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camArcPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamArcPlanPanel=function renderCamArcPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camArcPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camArcPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camArcPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camArcPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camArcPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camTrackingPlanPanel", function(){
(function(){
var panel = document.getElementById('camTrackingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camTrackingPlan-card';
var l = document.createElement('div');
l.className = 'camTrackingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camTrackingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamTrackingPlanPanel=function renderCamTrackingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camTrackingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camTrackingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camTrackingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camTrackingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camTrackingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camLeadingPlanPanel", function(){
(function(){
var panel = document.getElementById('camLeadingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camLeadingPlan-card';
var l = document.createElement('div');
l.className = 'camLeadingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camLeadingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamLeadingPlanPanel=function renderCamLeadingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camLeadingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camLeadingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camLeadingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camLeadingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camLeadingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camCranePlanPanel", function(){
(function(){
var panel = document.getElementById('camCranePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camCranePlan-card';
var l = document.createElement('div');
l.className = 'camCranePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camCranePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamCranePlanPanel=function renderCamCranePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camCranePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camCranePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camCranePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camCranePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camCranePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camDroneRevealPlanPanel", function(){
(function(){
var panel = document.getElementById('camDroneRevealPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camDroneRevealPlan-card';
var l = document.createElement('div');
l.className = 'camDroneRevealPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camDroneRevealPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamDroneRevealPlanPanel=function renderCamDroneRevealPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camDroneRevealPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camDroneRevealPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camDroneRevealPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camDroneRevealPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camDroneRevealPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camFpvPlanPanel", function(){
(function(){
var panel = document.getElementById('camFpvPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camFpvPlan-card';
var l = document.createElement('div');
l.className = 'camFpvPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camFpvPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamFpvPlanPanel=function renderCamFpvPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camFpvPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camFpvPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camFpvPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camFpvPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camFpvPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camHandheldPlanPanel", function(){
(function(){
var panel = document.getElementById('camHandheldPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camHandheldPlan-card';
var l = document.createElement('div');
l.className = 'camHandheldPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camHandheldPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamHandheldPlanPanel=function renderCamHandheldPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camHandheldPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camHandheldPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camHandheldPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camHandheldPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camHandheldPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camWhipPanPlanPanel", function(){
(function(){
var panel = document.getElementById('camWhipPanPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camWhipPanPlan-card';
var l = document.createElement('div');
l.className = 'camWhipPanPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camWhipPanPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamWhipPanPlanPanel=function renderCamWhipPanPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camWhipPanPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camWhipPanPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camWhipPanPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camWhipPanPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camWhipPanPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camRackFocusPlanPanel", function(){
(function(){
var panel = document.getElementById('camRackFocusPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camRackFocusPlan-card';
var l = document.createElement('div');
l.className = 'camRackFocusPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camRackFocusPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamRackFocusPlanPanel=function renderCamRackFocusPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camRackFocusPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camRackFocusPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camRackFocusPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camRackFocusPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camRackFocusPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camDutchAnglePlanPanel", function(){
(function(){
var panel = document.getElementById('camDutchAnglePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camDutchAnglePlan-card';
var l = document.createElement('div');
l.className = 'camDutchAnglePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camDutchAnglePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamDutchAnglePlanPanel=function renderCamDutchAnglePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camDutchAnglePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camDutchAnglePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camDutchAnglePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camDutchAnglePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camDutchAnglePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camTopDownPlanPanel", function(){
(function(){
var panel = document.getElementById('camTopDownPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camTopDownPlan-card';
var l = document.createElement('div');
l.className = 'camTopDownPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camTopDownPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamTopDownPlanPanel=function renderCamTopDownPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camTopDownPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camTopDownPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camTopDownPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camTopDownPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camTopDownPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camLowAnglePlanPanel", function(){
(function(){
var panel = document.getElementById('camLowAnglePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camLowAnglePlan-card';
var l = document.createElement('div');
l.className = 'camLowAnglePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camLowAnglePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamLowAnglePlanPanel=function renderCamLowAnglePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camLowAnglePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camLowAnglePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camLowAnglePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camLowAnglePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camLowAnglePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camOverShoulderPlanPanel", function(){
(function(){
var panel = document.getElementById('camOverShoulderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camOverShoulderPlan-card';
var l = document.createElement('div');
l.className = 'camOverShoulderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camOverShoulderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamOverShoulderPlanPanel=function renderCamOverShoulderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camOverShoulderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camOverShoulderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camOverShoulderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camOverShoulderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camOverShoulderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camPovPlanPanel", function(){
(function(){
var panel = document.getElementById('camPovPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camPovPlan-card';
var l = document.createElement('div');
l.className = 'camPovPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camPovPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamPovPlanPanel=function renderCamPovPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camPovPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camPovPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camPovPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camPovPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camPovPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camSpeedRampPlanPanel", function(){
(function(){
var panel = document.getElementById('camSpeedRampPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camSpeedRampPlan-card';
var l = document.createElement('div');
l.className = 'camSpeedRampPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camSpeedRampPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamSpeedRampPlanPanel=function renderCamSpeedRampPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camSpeedRampPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camSpeedRampPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camSpeedRampPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camSpeedRampPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camSpeedRampPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("camFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('camFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'camFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'camFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'camFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCamFinalComparePlanPanel=function renderCamFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('camFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('camFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('camFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'camFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'camFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengSameSurfacePlanPanel", function(){
(function(){
var panel = document.getElementById('guofengSameSurfacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengSameSurfacePlan-card';
var l = document.createElement('div');
l.className = 'guofengSameSurfacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengSameSurfacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengSameSurfacePlanPanel=function renderGuofengSameSurfacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengSameSurfacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengSameSurfacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengSameSurfacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengSameSurfacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengSameSurfacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengSphereDyePlanPanel", function(){
(function(){
var panel = document.getElementById('guofengSphereDyePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengSphereDyePlan-card';
var l = document.createElement('div');
l.className = 'guofengSphereDyePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengSphereDyePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengSphereDyePlanPanel=function renderGuofengSphereDyePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengSphereDyePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengSphereDyePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengSphereDyePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengSphereDyePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengSphereDyePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengBleachPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengBleachPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengBleachPlan-card';
var l = document.createElement('div');
l.className = 'guofengBleachPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengBleachPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengBleachPlanPanel=function renderGuofengBleachPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengBleachPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengBleachPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengBleachPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengBleachPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengBleachPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengHeroColorPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengHeroColorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengHeroColorPlan-card';
var l = document.createElement('div');
l.className = 'guofengHeroColorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengHeroColorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengHeroColorPlanPanel=function renderGuofengHeroColorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengHeroColorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengHeroColorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengHeroColorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengHeroColorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengHeroColorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengThreeLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengThreeLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengThreeLayerPlan-card';
var l = document.createElement('div');
l.className = 'guofengThreeLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengThreeLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengThreeLayerPlanPanel=function renderGuofengThreeLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengThreeLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengThreeLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengThreeLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengThreeLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengThreeLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengStoryboardRulesPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengStoryboardRulesPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengStoryboardRulesPlan-card';
var l = document.createElement('div');
l.className = 'guofengStoryboardRulesPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengStoryboardRulesPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengStoryboardRulesPlanPanel=function renderGuofengStoryboardRulesPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengStoryboardRulesPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengStoryboardRulesPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengStoryboardRulesPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengStoryboardRulesPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengStoryboardRulesPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengQuietMotionPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengQuietMotionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengQuietMotionPlan-card';
var l = document.createElement('div');
l.className = 'guofengQuietMotionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengQuietMotionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengQuietMotionPlanPanel=function renderGuofengQuietMotionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengQuietMotionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengQuietMotionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengQuietMotionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengQuietMotionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengQuietMotionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengFirstBurstPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengFirstBurstPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengFirstBurstPlan-card';
var l = document.createElement('div');
l.className = 'guofengFirstBurstPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengFirstBurstPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengFirstBurstPlanPanel=function renderGuofengFirstBurstPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengFirstBurstPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengFirstBurstPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengFirstBurstPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengFirstBurstPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengFirstBurstPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengDetonateKitPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengDetonateKitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengDetonateKitPlan-card';
var l = document.createElement('div');
l.className = 'guofengDetonateKitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengDetonateKitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengDetonateKitPlanPanel=function renderGuofengDetonateKitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengDetonateKitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengDetonateKitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengDetonateKitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengDetonateKitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengDetonateKitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengSixGatePlanPanel", function(){
(function(){
var panel = document.getElementById('guofengSixGatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengSixGatePlan-card';
var l = document.createElement('div');
l.className = 'guofengSixGatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengSixGatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengSixGatePlanPanel=function renderGuofengSixGatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengSixGatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengSixGatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengSixGatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengSixGatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengSixGatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengBeatCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengBeatCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengBeatCheckPlan-card';
var l = document.createElement('div');
l.className = 'guofengBeatCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengBeatCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengBeatCheckPlanPanel=function renderGuofengBeatCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengBeatCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengBeatCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengBeatCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengBeatCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengBeatCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengFlickerCheckPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengFlickerCheckPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengFlickerCheckPlan-card';
var l = document.createElement('div');
l.className = 'guofengFlickerCheckPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengFlickerCheckPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengFlickerCheckPlanPanel=function renderGuofengFlickerCheckPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengFlickerCheckPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengFlickerCheckPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengFlickerCheckPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengFlickerCheckPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengFlickerCheckPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengLoopDiffPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengLoopDiffPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengLoopDiffPlan-card';
var l = document.createElement('div');
l.className = 'guofengLoopDiffPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengLoopDiffPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengLoopDiffPlanPanel=function renderGuofengLoopDiffPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengLoopDiffPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengLoopDiffPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengLoopDiffPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengLoopDiffPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengLoopDiffPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengSideFacePlanPanel", function(){
(function(){
var panel = document.getElementById('guofengSideFacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengSideFacePlan-card';
var l = document.createElement('div');
l.className = 'guofengSideFacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengSideFacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengSideFacePlanPanel=function renderGuofengSideFacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengSideFacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengSideFacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengSideFacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengSideFacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengSideFacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengSceneVaryPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengSceneVaryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengSceneVaryPlan-card';
var l = document.createElement('div');
l.className = 'guofengSceneVaryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengSceneVaryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengSceneVaryPlanPanel=function renderGuofengSceneVaryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengSceneVaryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengSceneVaryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengSceneVaryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengSceneVaryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengSceneVaryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengHatchingPlanPanel", function(){
(function(){
var panel = document.getElementById('guofengHatchingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengHatchingPlan-card';
var l = document.createElement('div');
l.className = 'guofengHatchingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengHatchingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengHatchingPlanPanel=function renderGuofengHatchingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengHatchingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengHatchingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengHatchingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengHatchingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengHatchingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaMaterialTablePlanPanel", function(){
(function(){
var panel = document.getElementById('physikaMaterialTablePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaMaterialTablePlan-card';
var l = document.createElement('div');
l.className = 'physikaMaterialTablePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaMaterialTablePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaMaterialTablePlanPanel=function renderPhysikaMaterialTablePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaMaterialTablePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaMaterialTablePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaMaterialTablePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaMaterialTablePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaMaterialTablePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaCleanCriterionPlanPanel", function(){
(function(){
var panel = document.getElementById('physikaCleanCriterionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaCleanCriterionPlan-card';
var l = document.createElement('div');
l.className = 'physikaCleanCriterionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaCleanCriterionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaCleanCriterionPlanPanel=function renderPhysikaCleanCriterionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaCleanCriterionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaCleanCriterionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaCleanCriterionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaCleanCriterionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaCleanCriterionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaShortBakePlanPanel", function(){
(function(){
var panel = document.getElementById('physikaShortBakePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaShortBakePlan-card';
var l = document.createElement('div');
l.className = 'physikaShortBakePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaShortBakePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaShortBakePlanPanel=function renderPhysikaShortBakePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaShortBakePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaShortBakePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaShortBakePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaShortBakePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaShortBakePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaErrorDataPlanPanel", function(){
(function(){
var panel = document.getElementById('physikaErrorDataPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaErrorDataPlan-card';
var l = document.createElement('div');
l.className = 'physikaErrorDataPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaErrorDataPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaErrorDataPlanPanel=function renderPhysikaErrorDataPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaErrorDataPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaErrorDataPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaErrorDataPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaErrorDataPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaErrorDataPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaRigidCpuPlanPanel", function(){
(function(){
var panel = document.getElementById('physikaRigidCpuPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaRigidCpuPlan-card';
var l = document.createElement('div');
l.className = 'physikaRigidCpuPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaRigidCpuPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaRigidCpuPlanPanel=function renderPhysikaRigidCpuPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaRigidCpuPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaRigidCpuPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaRigidCpuPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaRigidCpuPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaRigidCpuPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaClothGpuGatePlanPanel", function(){
(function(){
var panel = document.getElementById('physikaClothGpuGatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaClothGpuGatePlan-card';
var l = document.createElement('div');
l.className = 'physikaClothGpuGatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaClothGpuGatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaClothGpuGatePlanPanel=function renderPhysikaClothGpuGatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaClothGpuGatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaClothGpuGatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaClothGpuGatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaClothGpuGatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaClothGpuGatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("physikaAcceptancePlanPanel", function(){
(function(){
var panel = document.getElementById('physikaAcceptancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'physikaAcceptancePlan-card';
var l = document.createElement('div');
l.className = 'physikaAcceptancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'physikaAcceptancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhysikaAcceptancePlanPanel=function renderPhysikaAcceptancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('physikaAcceptancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('physikaAcceptancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('physikaAcceptancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'physikaAcceptancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'physikaAcceptancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("guofengFinalComparePlanPanel", function(){
(function(){
var panel = document.getElementById('guofengFinalComparePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'guofengFinalComparePlan-card';
var l = document.createElement('div');
l.className = 'guofengFinalComparePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'guofengFinalComparePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGuofengFinalComparePlanPanel=function renderGuofengFinalComparePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('guofengFinalComparePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('guofengFinalComparePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('guofengFinalComparePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'guofengFinalComparePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'guofengFinalComparePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retroDatamoshMeltPlanPanel", function(){
(function(){
var panel = document.getElementById('retroDatamoshMeltPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retroDatamoshMeltPlan-card';
var l = document.createElement('div');
l.className = 'retroDatamoshMeltPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retroDatamoshMeltPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetroDatamoshMeltPlanPanel=function renderRetroDatamoshMeltPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retroDatamoshMeltPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retroDatamoshMeltPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retroDatamoshMeltPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retroDatamoshMeltPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retroDatamoshMeltPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  if (typeof window !== 'undefined' && typeof window.__dshRegisterDataShard === 'function') window.__dshRegisterDataShard(4, fns);
})();
