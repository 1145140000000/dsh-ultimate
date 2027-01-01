/* DSH Static Data Shard #2 (20270101-ae15) — 411 modules */
(function(){
  var fns = {};
  function reg(id, fn) { if (!fns[id]) fns[id] = []; fns[id].push(fn); }
  reg("novelizationPlanPanel", function(){
(function(){
var panel = document.getElementById('novelizationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'novelizationPlan-card';
var l = document.createElement('div');
l.className = 'novelizationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'novelizationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNovelizationPlanPanel=function renderNovelizationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('novelizationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('novelizationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('novelizationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'novelizationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'novelizationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("comicAdaptationPlanPanel", function(){
(function(){
var panel = document.getElementById('comicAdaptationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'comicAdaptationPlan-card';
var l = document.createElement('div');
l.className = 'comicAdaptationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'comicAdaptationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderComicAdaptationPlanPanel=function renderComicAdaptationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('comicAdaptationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('comicAdaptationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('comicAdaptationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'comicAdaptationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'comicAdaptationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("audioDramaPlanPanel", function(){
(function(){
var panel = document.getElementById('audioDramaPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'audioDramaPlan-card';
var l = document.createElement('div');
l.className = 'audioDramaPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'audioDramaPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAudioDramaPlanPanel=function renderAudioDramaPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('audioDramaPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('audioDramaPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('audioDramaPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'audioDramaPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'audioDramaPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("podcastFictionPlanPanel", function(){
(function(){
var panel = document.getElementById('podcastFictionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'podcastFictionPlan-card';
var l = document.createElement('div');
l.className = 'podcastFictionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'podcastFictionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPodcastFictionPlanPanel=function renderPodcastFictionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('podcastFictionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('podcastFictionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('podcastFictionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'podcastFictionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'podcastFictionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interactiveStoryPlanPanel", function(){
(function(){
var panel = document.getElementById('interactiveStoryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interactiveStoryPlan-card';
var l = document.createElement('div');
l.className = 'interactiveStoryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interactiveStoryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteractiveStoryPlanPanel=function renderInteractiveStoryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interactiveStoryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interactiveStoryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interactiveStoryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interactiveStoryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interactiveStoryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("transmediaStoryPlanPanel", function(){
(function(){
var panel = document.getElementById('transmediaStoryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'transmediaStoryPlan-card';
var l = document.createElement('div');
l.className = 'transmediaStoryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'transmediaStoryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTransmediaStoryPlanPanel=function renderTransmediaStoryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('transmediaStoryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('transmediaStoryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('transmediaStoryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'transmediaStoryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'transmediaStoryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gameLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('gameLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gameLicensingPlan-card';
var l = document.createElement('div');
l.className = 'gameLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gameLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGameLicensingPlanPanel=function renderGameLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gameLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gameLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gameLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gameLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gameLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mobileGamePlanPanel", function(){
(function(){
var panel = document.getElementById('mobileGamePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mobileGamePlan-card';
var l = document.createElement('div');
l.className = 'mobileGamePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mobileGamePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMobileGamePlanPanel=function renderMobileGamePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mobileGamePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mobileGamePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mobileGamePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mobileGamePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mobileGamePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("consoleGamePlanPanel", function(){
(function(){
var panel = document.getElementById('consoleGamePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'consoleGamePlan-card';
var l = document.createElement('div');
l.className = 'consoleGamePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'consoleGamePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderConsoleGamePlanPanel=function renderConsoleGamePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('consoleGamePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('consoleGamePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('consoleGamePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'consoleGamePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'consoleGamePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vrExperiencePlanPanel", function(){
(function(){
var panel = document.getElementById('vrExperiencePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vrExperiencePlan-card';
var l = document.createElement('div');
l.className = 'vrExperiencePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vrExperiencePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVrExperiencePlanPanel=function renderVrExperiencePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vrExperiencePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vrExperiencePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vrExperiencePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vrExperiencePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vrExperiencePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("arExperiencePlanPanel", function(){
(function(){
var panel = document.getElementById('arExperiencePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'arExperiencePlan-card';
var l = document.createElement('div');
l.className = 'arExperiencePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'arExperiencePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderArExperiencePlanPanel=function renderArExperiencePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('arExperiencePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('arExperiencePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('arExperiencePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'arExperiencePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'arExperiencePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("themeParkPlanPanel", function(){
(function(){
var panel = document.getElementById('themeParkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'themeParkPlan-card';
var l = document.createElement('div');
l.className = 'themeParkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'themeParkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderThemeParkPlanPanel=function renderThemeParkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('themeParkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('themeParkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('themeParkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'themeParkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'themeParkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("immersiveExhibitionPlanPanel", function(){
(function(){
var panel = document.getElementById('immersiveExhibitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'immersiveExhibitionPlan-card';
var l = document.createElement('div');
l.className = 'immersiveExhibitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'immersiveExhibitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderImmersiveExhibitionPlanPanel=function renderImmersiveExhibitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('immersiveExhibitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('immersiveExhibitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('immersiveExhibitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'immersiveExhibitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'immersiveExhibitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("escapeRoomPlanPanel", function(){
(function(){
var panel = document.getElementById('escapeRoomPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'escapeRoomPlan-card';
var l = document.createElement('div');
l.className = 'escapeRoomPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'escapeRoomPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEscapeRoomPlanPanel=function renderEscapeRoomPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('escapeRoomPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('escapeRoomPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('escapeRoomPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'escapeRoomPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'escapeRoomPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("boardGamePlanPanel", function(){
(function(){
var panel = document.getElementById('boardGamePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'boardGamePlan-card';
var l = document.createElement('div');
l.className = 'boardGamePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'boardGamePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBoardGamePlanPanel=function renderBoardGamePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('boardGamePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('boardGamePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('boardGamePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'boardGamePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'boardGamePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cardGamePlanPanel", function(){
(function(){
var panel = document.getElementById('cardGamePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cardGamePlan-card';
var l = document.createElement('div');
l.className = 'cardGamePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cardGamePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCardGamePlanPanel=function renderCardGamePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cardGamePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cardGamePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cardGamePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cardGamePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cardGamePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("collectibleFigurePlanPanel", function(){
(function(){
var panel = document.getElementById('collectibleFigurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'collectibleFigurePlan-card';
var l = document.createElement('div');
l.className = 'collectibleFigurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'collectibleFigurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCollectibleFigurePlanPanel=function renderCollectibleFigurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('collectibleFigurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('collectibleFigurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('collectibleFigurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'collectibleFigurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'collectibleFigurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("apparelLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('apparelLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'apparelLicensingPlan-card';
var l = document.createElement('div');
l.className = 'apparelLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'apparelLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderApparelLicensingPlanPanel=function renderApparelLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('apparelLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('apparelLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('apparelLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'apparelLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'apparelLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foodLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('foodLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foodLicensingPlan-card';
var l = document.createElement('div');
l.className = 'foodLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foodLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoodLicensingPlanPanel=function renderFoodLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foodLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foodLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foodLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foodLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foodLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("toyLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('toyLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'toyLicensingPlan-card';
var l = document.createElement('div');
l.className = 'toyLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'toyLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderToyLicensingPlanPanel=function renderToyLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('toyLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('toyLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('toyLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'toyLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'toyLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stationeryLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('stationeryLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stationeryLicensingPlan-card';
var l = document.createElement('div');
l.className = 'stationeryLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stationeryLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStationeryLicensingPlanPanel=function renderStationeryLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stationeryLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stationeryLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stationeryLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stationeryLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stationeryLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("homeGoodsPlanPanel", function(){
(function(){
var panel = document.getElementById('homeGoodsPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'homeGoodsPlan-card';
var l = document.createElement('div');
l.className = 'homeGoodsPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'homeGoodsPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHomeGoodsPlanPanel=function renderHomeGoodsPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('homeGoodsPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('homeGoodsPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('homeGoodsPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'homeGoodsPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'homeGoodsPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("beautyLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('beautyLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'beautyLicensingPlan-card';
var l = document.createElement('div');
l.className = 'beautyLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'beautyLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBeautyLicensingPlanPanel=function renderBeautyLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('beautyLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('beautyLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('beautyLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'beautyLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'beautyLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("digitalCollectiblePlanPanel", function(){
(function(){
var panel = document.getElementById('digitalCollectiblePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'digitalCollectiblePlan-card';
var l = document.createElement('div');
l.className = 'digitalCollectiblePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'digitalCollectiblePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDigitalCollectiblePlanPanel=function renderDigitalCollectiblePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('digitalCollectiblePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('digitalCollectiblePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('digitalCollectiblePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'digitalCollectiblePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'digitalCollectiblePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("avatarLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('avatarLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'avatarLicensingPlan-card';
var l = document.createElement('div');
l.className = 'avatarLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'avatarLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAvatarLicensingPlanPanel=function renderAvatarLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('avatarLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('avatarLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('avatarLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'avatarLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'avatarLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("emojiLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('emojiLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'emojiLicensingPlan-card';
var l = document.createElement('div');
l.className = 'emojiLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'emojiLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEmojiLicensingPlanPanel=function renderEmojiLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('emojiLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('emojiLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('emojiLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'emojiLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'emojiLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fontLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('fontLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fontLicensingPlan-card';
var l = document.createElement('div');
l.className = 'fontLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fontLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFontLicensingPlanPanel=function renderFontLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fontLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fontLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fontLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fontLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fontLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("musicLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('musicLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'musicLicensingPlan-card';
var l = document.createElement('div');
l.className = 'musicLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'musicLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMusicLicensingPlanPanel=function renderMusicLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('musicLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('musicLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('musicLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'musicLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'musicLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("clipLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('clipLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'clipLicensingPlan-card';
var l = document.createElement('div');
l.className = 'clipLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'clipLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClipLicensingPlanPanel=function renderClipLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('clipLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('clipLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('clipLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'clipLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'clipLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stockFootagePlanPanel", function(){
(function(){
var panel = document.getElementById('stockFootagePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stockFootagePlan-card';
var l = document.createElement('div');
l.className = 'stockFootagePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stockFootagePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStockFootagePlanPanel=function renderStockFootagePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stockFootagePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stockFootagePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stockFootagePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stockFootagePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stockFootagePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("heritageArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('heritageArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'heritageArchivePlan-card';
var l = document.createElement('div');
l.className = 'heritageArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'heritageArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHeritageArchivePlanPanel=function renderHeritageArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('heritageArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('heritageArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('heritageArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'heritageArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'heritageArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("filmRestorationPlanPanel", function(){
(function(){
var panel = document.getElementById('filmRestorationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'filmRestorationPlan-card';
var l = document.createElement('div');
l.className = 'filmRestorationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'filmRestorationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFilmRestorationPlanPanel=function renderFilmRestorationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('filmRestorationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('filmRestorationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('filmRestorationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'filmRestorationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'filmRestorationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("digitalPreservationPlanPanel", function(){
(function(){
var panel = document.getElementById('digitalPreservationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'digitalPreservationPlan-card';
var l = document.createElement('div');
l.className = 'digitalPreservationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'digitalPreservationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDigitalPreservationPlanPanel=function renderDigitalPreservationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('digitalPreservationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('digitalPreservationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('digitalPreservationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'digitalPreservationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'digitalPreservationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("formatMigrationPlanPanel", function(){
(function(){
var panel = document.getElementById('formatMigrationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'formatMigrationPlan-card';
var l = document.createElement('div');
l.className = 'formatMigrationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'formatMigrationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFormatMigrationPlanPanel=function renderFormatMigrationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('formatMigrationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('formatMigrationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('formatMigrationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'formatMigrationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'formatMigrationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("metadataArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('metadataArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'metadataArchivePlan-card';
var l = document.createElement('div');
l.className = 'metadataArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'metadataArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMetadataArchivePlanPanel=function renderMetadataArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('metadataArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('metadataArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('metadataArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'metadataArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'metadataArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("oralHistoryPlanPanel", function(){
(function(){
var panel = document.getElementById('oralHistoryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'oralHistoryPlan-card';
var l = document.createElement('div');
l.className = 'oralHistoryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'oralHistoryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOralHistoryPlanPanel=function renderOralHistoryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('oralHistoryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('oralHistoryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('oralHistoryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'oralHistoryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'oralHistoryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("behindScenesArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('behindScenesArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'behindScenesArchivePlan-card';
var l = document.createElement('div');
l.className = 'behindScenesArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'behindScenesArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBehindScenesArchivePlanPanel=function renderBehindScenesArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('behindScenesArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('behindScenesArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('behindScenesArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'behindScenesArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'behindScenesArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("propArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('propArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'propArchivePlan-card';
var l = document.createElement('div');
l.className = 'propArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'propArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPropArchivePlanPanel=function renderPropArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('propArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('propArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('propArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'propArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'propArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("costumeArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('costumeArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'costumeArchivePlan-card';
var l = document.createElement('div');
l.className = 'costumeArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'costumeArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCostumeArchivePlanPanel=function renderCostumeArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('costumeArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('costumeArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('costumeArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'costumeArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'costumeArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scriptArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('scriptArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scriptArchivePlan-card';
var l = document.createElement('div');
l.className = 'scriptArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scriptArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScriptArchivePlanPanel=function renderScriptArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scriptArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scriptArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scriptArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scriptArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scriptArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("storyboardArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('storyboardArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'storyboardArchivePlan-card';
var l = document.createElement('div');
l.className = 'storyboardArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'storyboardArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStoryboardArchivePlanPanel=function renderStoryboardArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('storyboardArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('storyboardArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('storyboardArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'storyboardArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'storyboardArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scoreArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('scoreArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scoreArchivePlan-card';
var l = document.createElement('div');
l.className = 'scoreArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scoreArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScoreArchivePlanPanel=function renderScoreArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scoreArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scoreArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scoreArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scoreArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scoreArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("posterArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('posterArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'posterArchivePlan-card';
var l = document.createElement('div');
l.className = 'posterArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'posterArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPosterArchivePlanPanel=function renderPosterArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('posterArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('posterArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('posterArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'posterArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'posterArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("photoArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('photoArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'photoArchivePlan-card';
var l = document.createElement('div');
l.className = 'photoArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'photoArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPhotoArchivePlanPanel=function renderPhotoArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('photoArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('photoArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('photoArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'photoArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'photoArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fanArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('fanArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fanArchivePlan-card';
var l = document.createElement('div');
l.className = 'fanArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fanArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFanArchivePlanPanel=function renderFanArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fanArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fanArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fanArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fanArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fanArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("academicAccessPlanPanel", function(){
(function(){
var panel = document.getElementById('academicAccessPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'academicAccessPlan-card';
var l = document.createElement('div');
l.className = 'academicAccessPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'academicAccessPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAcademicAccessPlanPanel=function renderAcademicAccessPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('academicAccessPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('academicAccessPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('academicAccessPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'academicAccessPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'academicAccessPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("researchLicensingPlanPanel", function(){
(function(){
var panel = document.getElementById('researchLicensingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'researchLicensingPlan-card';
var l = document.createElement('div');
l.className = 'researchLicensingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'researchLicensingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderResearchLicensingPlanPanel=function renderResearchLicensingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('researchLicensingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('researchLicensingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('researchLicensingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'researchLicensingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'researchLicensingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retrospectiveCatalogPlanPanel", function(){
(function(){
var panel = document.getElementById('retrospectiveCatalogPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retrospectiveCatalogPlan-card';
var l = document.createElement('div');
l.className = 'retrospectiveCatalogPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retrospectiveCatalogPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetrospectiveCatalogPlanPanel=function renderRetrospectiveCatalogPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retrospectiveCatalogPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retrospectiveCatalogPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retrospectiveCatalogPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retrospectiveCatalogPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retrospectiveCatalogPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("anniversaryEditionPlanPanel", function(){
(function(){
var panel = document.getElementById('anniversaryEditionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'anniversaryEditionPlan-card';
var l = document.createElement('div');
l.className = 'anniversaryEditionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'anniversaryEditionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnniversaryEditionPlanPanel=function renderAnniversaryEditionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('anniversaryEditionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('anniversaryEditionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('anniversaryEditionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'anniversaryEditionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'anniversaryEditionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("legacyDocumentaryPlanPanel", function(){
(function(){
var panel = document.getElementById('legacyDocumentaryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'legacyDocumentaryPlan-card';
var l = document.createElement('div');
l.className = 'legacyDocumentaryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'legacyDocumentaryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLegacyDocumentaryPlanPanel=function renderLegacyDocumentaryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('legacyDocumentaryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('legacyDocumentaryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('legacyDocumentaryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'legacyDocumentaryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'legacyDocumentaryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("memorialExhibitionPlanPanel", function(){
(function(){
var panel = document.getElementById('memorialExhibitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'memorialExhibitionPlan-card';
var l = document.createElement('div');
l.className = 'memorialExhibitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'memorialExhibitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMemorialExhibitionPlanPanel=function renderMemorialExhibitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('memorialExhibitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('memorialExhibitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('memorialExhibitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'memorialExhibitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'memorialExhibitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hallOfFamePlanPanel", function(){
(function(){
var panel = document.getElementById('hallOfFamePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hallOfFamePlan-card';
var l = document.createElement('div');
l.className = 'hallOfFamePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hallOfFamePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHallOfFamePlanPanel=function renderHallOfFamePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hallOfFamePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hallOfFamePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hallOfFamePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hallOfFamePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hallOfFamePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scholarshipFundPlanPanel", function(){
(function(){
var panel = document.getElementById('scholarshipFundPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scholarshipFundPlan-card';
var l = document.createElement('div');
l.className = 'scholarshipFundPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scholarshipFundPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScholarshipFundPlanPanel=function renderScholarshipFundPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scholarshipFundPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scholarshipFundPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scholarshipFundPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scholarshipFundPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scholarshipFundPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foundationProgramPlanPanel", function(){
(function(){
var panel = document.getElementById('foundationProgramPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foundationProgramPlan-card';
var l = document.createElement('div');
l.className = 'foundationProgramPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foundationProgramPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoundationProgramPlanPanel=function renderFoundationProgramPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foundationProgramPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foundationProgramPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foundationProgramPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foundationProgramPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foundationProgramPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("publicEducationPlanPanel", function(){
(function(){
var panel = document.getElementById('publicEducationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'publicEducationPlan-card';
var l = document.createElement('div');
l.className = 'publicEducationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'publicEducationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPublicEducationPlanPanel=function renderPublicEducationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('publicEducationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('publicEducationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('publicEducationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'publicEducationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'publicEducationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("workshopTrainingPlanPanel", function(){
(function(){
var panel = document.getElementById('workshopTrainingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'workshopTrainingPlan-card';
var l = document.createElement('div');
l.className = 'workshopTrainingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'workshopTrainingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorkshopTrainingPlanPanel=function renderWorkshopTrainingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('workshopTrainingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('workshopTrainingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('workshopTrainingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'workshopTrainingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'workshopTrainingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mentorshipProgramPlanPanel", function(){
(function(){
var panel = document.getElementById('mentorshipProgramPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mentorshipProgramPlan-card';
var l = document.createElement('div');
l.className = 'mentorshipProgramPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mentorshipProgramPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMentorshipProgramPlanPanel=function renderMentorshipProgramPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mentorshipProgramPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mentorshipProgramPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mentorshipProgramPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mentorshipProgramPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mentorshipProgramPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("residencyProgramPlanPanel", function(){
(function(){
var panel = document.getElementById('residencyProgramPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'residencyProgramPlan-card';
var l = document.createElement('div');
l.className = 'residencyProgramPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'residencyProgramPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderResidencyProgramPlanPanel=function renderResidencyProgramPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('residencyProgramPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('residencyProgramPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('residencyProgramPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'residencyProgramPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'residencyProgramPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("openCallPlanPanel", function(){
(function(){
var panel = document.getElementById('openCallPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'openCallPlan-card';
var l = document.createElement('div');
l.className = 'openCallPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'openCallPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOpenCallPlanPanel=function renderOpenCallPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('openCallPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('openCallPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('openCallPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'openCallPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'openCallPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("jurySelectionPlanPanel", function(){
(function(){
var panel = document.getElementById('jurySelectionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'jurySelectionPlan-card';
var l = document.createElement('div');
l.className = 'jurySelectionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'jurySelectionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderJurySelectionPlanPanel=function renderJurySelectionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('jurySelectionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('jurySelectionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('jurySelectionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'jurySelectionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'jurySelectionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("grantReviewPlanPanel", function(){
(function(){
var panel = document.getElementById('grantReviewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'grantReviewPlan-card';
var l = document.createElement('div');
l.className = 'grantReviewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'grantReviewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGrantReviewPlanPanel=function renderGrantReviewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('grantReviewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('grantReviewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('grantReviewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'grantReviewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'grantReviewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("neighborhoodScreeningPlanPanel", function(){
(function(){
var panel = document.getElementById('neighborhoodScreeningPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'neighborhoodScreeningPlan-card';
var l = document.createElement('div');
l.className = 'neighborhoodScreeningPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'neighborhoodScreeningPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNeighborhoodScreeningPlanPanel=function renderNeighborhoodScreeningPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('neighborhoodScreeningPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('neighborhoodScreeningPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('neighborhoodScreeningPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'neighborhoodScreeningPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'neighborhoodScreeningPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("schoolTourPlanPanel", function(){
(function(){
var panel = document.getElementById('schoolTourPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'schoolTourPlan-card';
var l = document.createElement('div');
l.className = 'schoolTourPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'schoolTourPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSchoolTourPlanPanel=function renderSchoolTourPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('schoolTourPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('schoolTourPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('schoolTourPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'schoolTourPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'schoolTourPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("libraryArchivePlanPanel", function(){
(function(){
var panel = document.getElementById('libraryArchivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'libraryArchivePlan-card';
var l = document.createElement('div');
l.className = 'libraryArchivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'libraryArchivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLibraryArchivePlanPanel=function renderLibraryArchivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('libraryArchivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('libraryArchivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('libraryArchivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'libraryArchivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'libraryArchivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("galleryExhibitionPlanPanel", function(){
(function(){
var panel = document.getElementById('galleryExhibitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'galleryExhibitionPlan-card';
var l = document.createElement('div');
l.className = 'galleryExhibitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'galleryExhibitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGalleryExhibitionPlanPanel=function renderGalleryExhibitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('galleryExhibitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('galleryExhibitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('galleryExhibitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'galleryExhibitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'galleryExhibitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("festivalProgrammingPlanPanel", function(){
(function(){
var panel = document.getElementById('festivalProgrammingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'festivalProgrammingPlan-card';
var l = document.createElement('div');
l.className = 'festivalProgrammingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'festivalProgrammingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFestivalProgrammingPlanPanel=function renderFestivalProgrammingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('festivalProgrammingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('festivalProgrammingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('festivalProgrammingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'festivalProgrammingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'festivalProgrammingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("retrospectiveCurationPlanPanel", function(){
(function(){
var panel = document.getElementById('retrospectiveCurationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'retrospectiveCurationPlan-card';
var l = document.createElement('div');
l.className = 'retrospectiveCurationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'retrospectiveCurationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRetrospectiveCurationPlanPanel=function renderRetrospectiveCurationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('retrospectiveCurationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('retrospectiveCurationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('retrospectiveCurationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'retrospectiveCurationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'retrospectiveCurationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masterclassSeriesPlanPanel", function(){
(function(){
var panel = document.getElementById('masterclassSeriesPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masterclassSeriesPlan-card';
var l = document.createElement('div');
l.className = 'masterclassSeriesPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masterclassSeriesPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasterclassSeriesPlanPanel=function renderMasterclassSeriesPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masterclassSeriesPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masterclassSeriesPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masterclassSeriesPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masterclassSeriesPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masterclassSeriesPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("labIncubatorPlanPanel", function(){
(function(){
var panel = document.getElementById('labIncubatorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'labIncubatorPlan-card';
var l = document.createElement('div');
l.className = 'labIncubatorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'labIncubatorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLabIncubatorPlanPanel=function renderLabIncubatorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('labIncubatorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('labIncubatorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('labIncubatorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'labIncubatorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'labIncubatorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pitchForumPlanPanel", function(){
(function(){
var panel = document.getElementById('pitchForumPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pitchForumPlan-card';
var l = document.createElement('div');
l.className = 'pitchForumPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pitchForumPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPitchForumPlanPanel=function renderPitchForumPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pitchForumPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pitchForumPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pitchForumPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pitchForumPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pitchForumPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("coProductionMarketPlanPanel", function(){
(function(){
var panel = document.getElementById('coProductionMarketPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'coProductionMarketPlan-card';
var l = document.createElement('div');
l.className = 'coProductionMarketPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'coProductionMarketPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCoProductionMarketPlanPanel=function renderCoProductionMarketPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('coProductionMarketPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('coProductionMarketPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('coProductionMarketPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'coProductionMarketPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'coProductionMarketPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("distributionForumPlanPanel", function(){
(function(){
var panel = document.getElementById('distributionForumPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'distributionForumPlan-card';
var l = document.createElement('div');
l.className = 'distributionForumPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'distributionForumPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDistributionForumPlanPanel=function renderDistributionForumPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('distributionForumPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('distributionForumPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('distributionForumPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'distributionForumPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'distributionForumPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("audienceDevelopmentPlanPanel", function(){
(function(){
var panel = document.getElementById('audienceDevelopmentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'audienceDevelopmentPlan-card';
var l = document.createElement('div');
l.className = 'audienceDevelopmentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'audienceDevelopmentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAudienceDevelopmentPlanPanel=function renderAudienceDevelopmentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('audienceDevelopmentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('audienceDevelopmentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('audienceDevelopmentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'audienceDevelopmentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'audienceDevelopmentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("accessibilityProgramPlanPanel", function(){
(function(){
var panel = document.getElementById('accessibilityProgramPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'accessibilityProgramPlan-card';
var l = document.createElement('div');
l.className = 'accessibilityProgramPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'accessibilityProgramPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAccessibilityProgramPlanPanel=function renderAccessibilityProgramPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('accessibilityProgramPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('accessibilityProgramPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('accessibilityProgramPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'accessibilityProgramPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'accessibilityProgramPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sustainabilityProgramPlanPanel", function(){
(function(){
var panel = document.getElementById('sustainabilityProgramPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sustainabilityProgramPlan-card';
var l = document.createElement('div');
l.className = 'sustainabilityProgramPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sustainabilityProgramPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSustainabilityProgramPlanPanel=function renderSustainabilityProgramPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sustainabilityProgramPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sustainabilityProgramPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sustainabilityProgramPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sustainabilityProgramPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sustainabilityProgramPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("volunteerProgramPlanPanel", function(){
(function(){
var panel = document.getElementById('volunteerProgramPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'volunteerProgramPlan-card';
var l = document.createElement('div');
l.className = 'volunteerProgramPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'volunteerProgramPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVolunteerProgramPlanPanel=function renderVolunteerProgramPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('volunteerProgramPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('volunteerProgramPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('volunteerProgramPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'volunteerProgramPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'volunteerProgramPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("alumniNetworkPlanPanel", function(){
(function(){
var panel = document.getElementById('alumniNetworkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'alumniNetworkPlan-card';
var l = document.createElement('div');
l.className = 'alumniNetworkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'alumniNetworkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAlumniNetworkPlanPanel=function renderAlumniNetworkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('alumniNetworkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('alumniNetworkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('alumniNetworkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'alumniNetworkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'alumniNetworkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("partnershipDevelopmentPlanPanel", function(){
(function(){
var panel = document.getElementById('partnershipDevelopmentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'partnershipDevelopmentPlan-card';
var l = document.createElement('div');
l.className = 'partnershipDevelopmentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'partnershipDevelopmentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPartnershipDevelopmentPlanPanel=function renderPartnershipDevelopmentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('partnershipDevelopmentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('partnershipDevelopmentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('partnershipDevelopmentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'partnershipDevelopmentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'partnershipDevelopmentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("inbetweenSpacingPlanPanel", function(){
(function(){
var panel = document.getElementById('inbetweenSpacingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'inbetweenSpacingPlan-card';
var l = document.createElement('div');
l.className = 'inbetweenSpacingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'inbetweenSpacingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInbetweenSpacingPlanPanel=function renderInbetweenSpacingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('inbetweenSpacingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('inbetweenSpacingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('inbetweenSpacingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'inbetweenSpacingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'inbetweenSpacingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("exposureSheetPlanPanel", function(){
(function(){
var panel = document.getElementById('exposureSheetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'exposureSheetPlan-card';
var l = document.createElement('div');
l.className = 'exposureSheetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'exposureSheetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderExposureSheetPlanPanel=function renderExposureSheetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('exposureSheetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('exposureSheetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('exposureSheetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'exposureSheetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'exposureSheetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("keyPoseBreakdownPlanPanel", function(){
(function(){
var panel = document.getElementById('keyPoseBreakdownPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'keyPoseBreakdownPlan-card';
var l = document.createElement('div');
l.className = 'keyPoseBreakdownPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'keyPoseBreakdownPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKeyPoseBreakdownPlanPanel=function renderKeyPoseBreakdownPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('keyPoseBreakdownPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('keyPoseBreakdownPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('keyPoseBreakdownPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'keyPoseBreakdownPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'keyPoseBreakdownPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("timingChartPlanPanel", function(){
(function(){
var panel = document.getElementById('timingChartPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'timingChartPlan-card';
var l = document.createElement('div');
l.className = 'timingChartPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'timingChartPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTimingChartPlanPanel=function renderTimingChartPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('timingChartPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('timingChartPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('timingChartPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'timingChartPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'timingChartPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("arcTrajectoryPlanPanel", function(){
(function(){
var panel = document.getElementById('arcTrajectoryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'arcTrajectoryPlan-card';
var l = document.createElement('div');
l.className = 'arcTrajectoryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'arcTrajectoryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderArcTrajectoryPlanPanel=function renderArcTrajectoryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('arcTrajectoryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('arcTrajectoryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('arcTrajectoryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'arcTrajectoryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'arcTrajectoryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("squashStretchPlanPanel", function(){
(function(){
var panel = document.getElementById('squashStretchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'squashStretchPlan-card';
var l = document.createElement('div');
l.className = 'squashStretchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'squashStretchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSquashStretchPlanPanel=function renderSquashStretchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('squashStretchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('squashStretchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('squashStretchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'squashStretchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'squashStretchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("anticipationPosePlanPanel", function(){
(function(){
var panel = document.getElementById('anticipationPosePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'anticipationPosePlan-card';
var l = document.createElement('div');
l.className = 'anticipationPosePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'anticipationPosePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnticipationPosePlanPanel=function renderAnticipationPosePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('anticipationPosePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('anticipationPosePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('anticipationPosePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'anticipationPosePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'anticipationPosePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("followThroughPlanPanel", function(){
(function(){
var panel = document.getElementById('followThroughPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'followThroughPlan-card';
var l = document.createElement('div');
l.className = 'followThroughPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'followThroughPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFollowThroughPlanPanel=function renderFollowThroughPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('followThroughPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('followThroughPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('followThroughPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'followThroughPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'followThroughPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("overlappingActionPlanPanel", function(){
(function(){
var panel = document.getElementById('overlappingActionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'overlappingActionPlan-card';
var l = document.createElement('div');
l.className = 'overlappingActionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'overlappingActionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOverlappingActionPlanPanel=function renderOverlappingActionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('overlappingActionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('overlappingActionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('overlappingActionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'overlappingActionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'overlappingActionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("secondaryActionPlanPanel", function(){
(function(){
var panel = document.getElementById('secondaryActionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'secondaryActionPlan-card';
var l = document.createElement('div');
l.className = 'secondaryActionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'secondaryActionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSecondaryActionPlanPanel=function renderSecondaryActionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('secondaryActionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('secondaryActionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('secondaryActionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'secondaryActionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'secondaryActionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stagingSilhouettePlanPanel", function(){
(function(){
var panel = document.getElementById('stagingSilhouettePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stagingSilhouettePlan-card';
var l = document.createElement('div');
l.className = 'stagingSilhouettePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stagingSilhouettePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStagingSilhouettePlanPanel=function renderStagingSilhouettePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stagingSilhouettePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stagingSilhouettePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stagingSilhouettePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stagingSilhouettePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stagingSilhouettePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("appealDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('appealDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'appealDesignPlan-card';
var l = document.createElement('div');
l.className = 'appealDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'appealDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAppealDesignPlanPanel=function renderAppealDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('appealDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('appealDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('appealDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'appealDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'appealDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("solidDrawingPlanPanel", function(){
(function(){
var panel = document.getElementById('solidDrawingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'solidDrawingPlan-card';
var l = document.createElement('div');
l.className = 'solidDrawingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'solidDrawingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSolidDrawingPlanPanel=function renderSolidDrawingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('solidDrawingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('solidDrawingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('solidDrawingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'solidDrawingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'solidDrawingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("straightPosePlanPanel", function(){
(function(){
var panel = document.getElementById('straightPosePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'straightPosePlan-card';
var l = document.createElement('div');
l.className = 'straightPosePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'straightPosePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStraightPosePlanPanel=function renderStraightPosePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('straightPosePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('straightPosePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('straightPosePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'straightPosePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'straightPosePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("poseToPosePlanPanel", function(){
(function(){
var panel = document.getElementById('poseToPosePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'poseToPosePlan-card';
var l = document.createElement('div');
l.className = 'poseToPosePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'poseToPosePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPoseToPosePlanPanel=function renderPoseToPosePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('poseToPosePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('poseToPosePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('poseToPosePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'poseToPosePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'poseToPosePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("straightAheadPlanPanel", function(){
(function(){
var panel = document.getElementById('straightAheadPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'straightAheadPlan-card';
var l = document.createElement('div');
l.className = 'straightAheadPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'straightAheadPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStraightAheadPlanPanel=function renderStraightAheadPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('straightAheadPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('straightAheadPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('straightAheadPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'straightAheadPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'straightAheadPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("slowInOutPlanPanel", function(){
(function(){
var panel = document.getElementById('slowInOutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'slowInOutPlan-card';
var l = document.createElement('div');
l.className = 'slowInOutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'slowInOutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSlowInOutPlanPanel=function renderSlowInOutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('slowInOutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('slowInOutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('slowInOutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'slowInOutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'slowInOutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("exaggerationLevelPlanPanel", function(){
(function(){
var panel = document.getElementById('exaggerationLevelPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'exaggerationLevelPlan-card';
var l = document.createElement('div');
l.className = 'exaggerationLevelPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'exaggerationLevelPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderExaggerationLevelPlanPanel=function renderExaggerationLevelPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('exaggerationLevelPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('exaggerationLevelPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('exaggerationLevelPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'exaggerationLevelPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'exaggerationLevelPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("holdPosePlanPanel", function(){
(function(){
var panel = document.getElementById('holdPosePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'holdPosePlan-card';
var l = document.createElement('div');
l.className = 'holdPosePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'holdPosePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHoldPosePlanPanel=function renderHoldPosePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('holdPosePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('holdPosePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('holdPosePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'holdPosePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'holdPosePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("movingHoldPlanPanel", function(){
(function(){
var panel = document.getElementById('movingHoldPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'movingHoldPlan-card';
var l = document.createElement('div');
l.className = 'movingHoldPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'movingHoldPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMovingHoldPlanPanel=function renderMovingHoldPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('movingHoldPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('movingHoldPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('movingHoldPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'movingHoldPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'movingHoldPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cycleAnimationPlanPanel", function(){
(function(){
var panel = document.getElementById('cycleAnimationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cycleAnimationPlan-card';
var l = document.createElement('div');
l.className = 'cycleAnimationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cycleAnimationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCycleAnimationPlanPanel=function renderCycleAnimationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cycleAnimationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cycleAnimationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cycleAnimationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cycleAnimationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cycleAnimationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("walkCycleContactPlanPanel", function(){
(function(){
var panel = document.getElementById('walkCycleContactPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'walkCycleContactPlan-card';
var l = document.createElement('div');
l.className = 'walkCycleContactPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'walkCycleContactPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWalkCycleContactPlanPanel=function renderWalkCycleContactPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('walkCycleContactPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('walkCycleContactPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('walkCycleContactPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'walkCycleContactPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'walkCycleContactPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("runCycleFlightPlanPanel", function(){
(function(){
var panel = document.getElementById('runCycleFlightPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'runCycleFlightPlan-card';
var l = document.createElement('div');
l.className = 'runCycleFlightPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'runCycleFlightPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRunCycleFlightPlanPanel=function renderRunCycleFlightPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('runCycleFlightPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('runCycleFlightPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('runCycleFlightPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'runCycleFlightPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'runCycleFlightPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lipSyncPhonemePlanPanel", function(){
(function(){
var panel = document.getElementById('lipSyncPhonemePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lipSyncPhonemePlan-card';
var l = document.createElement('div');
l.className = 'lipSyncPhonemePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lipSyncPhonemePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLipSyncPhonemePlanPanel=function renderLipSyncPhonemePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lipSyncPhonemePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lipSyncPhonemePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lipSyncPhonemePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lipSyncPhonemePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lipSyncPhonemePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shotReverseShotPlanPanel", function(){
(function(){
var panel = document.getElementById('shotReverseShotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shotReverseShotPlan-card';
var l = document.createElement('div');
l.className = 'shotReverseShotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shotReverseShotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShotReverseShotPlanPanel=function renderShotReverseShotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shotReverseShotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shotReverseShotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shotReverseShotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shotReverseShotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shotReverseShotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("overShoulderPlanPanel", function(){
(function(){
var panel = document.getElementById('overShoulderPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'overShoulderPlan-card';
var l = document.createElement('div');
l.className = 'overShoulderPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'overShoulderPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOverShoulderPlanPanel=function renderOverShoulderPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('overShoulderPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('overShoulderPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('overShoulderPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'overShoulderPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'overShoulderPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("twoShotBlockingPlanPanel", function(){
(function(){
var panel = document.getElementById('twoShotBlockingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'twoShotBlockingPlan-card';
var l = document.createElement('div');
l.className = 'twoShotBlockingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'twoShotBlockingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTwoShotBlockingPlanPanel=function renderTwoShotBlockingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('twoShotBlockingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('twoShotBlockingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('twoShotBlockingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'twoShotBlockingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'twoShotBlockingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masterShotPlanPanel", function(){
(function(){
var panel = document.getElementById('masterShotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masterShotPlan-card';
var l = document.createElement('div');
l.className = 'masterShotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masterShotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasterShotPlanPanel=function renderMasterShotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masterShotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masterShotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masterShotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masterShotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masterShotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("insertShotPlanPanel", function(){
(function(){
var panel = document.getElementById('insertShotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'insertShotPlan-card';
var l = document.createElement('div');
l.className = 'insertShotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'insertShotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInsertShotPlanPanel=function renderInsertShotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('insertShotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('insertShotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('insertShotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'insertShotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'insertShotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cutawayShotPlanPanel", function(){
(function(){
var panel = document.getElementById('cutawayShotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cutawayShotPlan-card';
var l = document.createElement('div');
l.className = 'cutawayShotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cutawayShotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCutawayShotPlanPanel=function renderCutawayShotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cutawayShotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cutawayShotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cutawayShotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cutawayShotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cutawayShotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reactionShotPlanPanel", function(){
(function(){
var panel = document.getElementById('reactionShotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reactionShotPlan-card';
var l = document.createElement('div');
l.className = 'reactionShotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reactionShotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReactionShotPlanPanel=function renderReactionShotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reactionShotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reactionShotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reactionShotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reactionShotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reactionShotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("establishingShotPlanPanel", function(){
(function(){
var panel = document.getElementById('establishingShotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'establishingShotPlan-card';
var l = document.createElement('div');
l.className = 'establishingShotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'establishingShotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEstablishingShotPlanPanel=function renderEstablishingShotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('establishingShotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('establishingShotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('establishingShotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'establishingShotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'establishingShotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pointOfViewPlanPanel", function(){
(function(){
var panel = document.getElementById('pointOfViewPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pointOfViewPlan-card';
var l = document.createElement('div');
l.className = 'pointOfViewPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pointOfViewPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPointOfViewPlanPanel=function renderPointOfViewPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pointOfViewPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pointOfViewPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pointOfViewPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pointOfViewPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pointOfViewPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dutchAnglePlanPanel", function(){
(function(){
var panel = document.getElementById('dutchAnglePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dutchAnglePlan-card';
var l = document.createElement('div');
l.className = 'dutchAnglePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dutchAnglePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDutchAnglePlanPanel=function renderDutchAnglePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dutchAnglePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dutchAnglePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dutchAnglePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dutchAnglePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dutchAnglePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lowAnglePowerPlanPanel", function(){
(function(){
var panel = document.getElementById('lowAnglePowerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lowAnglePowerPlan-card';
var l = document.createElement('div');
l.className = 'lowAnglePowerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lowAnglePowerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLowAnglePowerPlanPanel=function renderLowAnglePowerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lowAnglePowerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lowAnglePowerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lowAnglePowerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lowAnglePowerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lowAnglePowerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("highAngleVulnerabilityPlanPanel", function(){
(function(){
var panel = document.getElementById('highAngleVulnerabilityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'highAngleVulnerabilityPlan-card';
var l = document.createElement('div');
l.className = 'highAngleVulnerabilityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'highAngleVulnerabilityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHighAngleVulnerabilityPlanPanel=function renderHighAngleVulnerabilityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('highAngleVulnerabilityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('highAngleVulnerabilityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('highAngleVulnerabilityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'highAngleVulnerabilityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'highAngleVulnerabilityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("closeUpIntensityPlanPanel", function(){
(function(){
var panel = document.getElementById('closeUpIntensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'closeUpIntensityPlan-card';
var l = document.createElement('div');
l.className = 'closeUpIntensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'closeUpIntensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCloseUpIntensityPlanPanel=function renderCloseUpIntensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('closeUpIntensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('closeUpIntensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('closeUpIntensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'closeUpIntensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'closeUpIntensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("extremeWidePlanPanel", function(){
(function(){
var panel = document.getElementById('extremeWidePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'extremeWidePlan-card';
var l = document.createElement('div');
l.className = 'extremeWidePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'extremeWidePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderExtremeWidePlanPanel=function renderExtremeWidePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('extremeWidePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('extremeWidePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('extremeWidePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'extremeWidePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'extremeWidePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mediumShotBalancePlanPanel", function(){
(function(){
var panel = document.getElementById('mediumShotBalancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mediumShotBalancePlan-card';
var l = document.createElement('div');
l.className = 'mediumShotBalancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mediumShotBalancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMediumShotBalancePlanPanel=function renderMediumShotBalancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mediumShotBalancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mediumShotBalancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mediumShotBalancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mediumShotBalancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mediumShotBalancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("trackingShotPlanPanel", function(){
(function(){
var panel = document.getElementById('trackingShotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'trackingShotPlan-card';
var l = document.createElement('div');
l.className = 'trackingShotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'trackingShotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTrackingShotPlanPanel=function renderTrackingShotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('trackingShotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('trackingShotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('trackingShotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'trackingShotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'trackingShotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dollyZoomPlanPanel", function(){
(function(){
var panel = document.getElementById('dollyZoomPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dollyZoomPlan-card';
var l = document.createElement('div');
l.className = 'dollyZoomPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dollyZoomPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDollyZoomPlanPanel=function renderDollyZoomPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dollyZoomPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dollyZoomPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dollyZoomPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dollyZoomPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dollyZoomPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("craneShotPlanPanel", function(){
(function(){
var panel = document.getElementById('craneShotPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'craneShotPlan-card';
var l = document.createElement('div');
l.className = 'craneShotPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'craneShotPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCraneShotPlanPanel=function renderCraneShotPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('craneShotPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('craneShotPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('craneShotPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'craneShotPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'craneShotPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("handheldEnergyPlanPanel", function(){
(function(){
var panel = document.getElementById('handheldEnergyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'handheldEnergyPlan-card';
var l = document.createElement('div');
l.className = 'handheldEnergyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'handheldEnergyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHandheldEnergyPlanPanel=function renderHandheldEnergyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('handheldEnergyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('handheldEnergyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('handheldEnergyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'handheldEnergyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'handheldEnergyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("staticFramePlanPanel", function(){
(function(){
var panel = document.getElementById('staticFramePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'staticFramePlan-card';
var l = document.createElement('div');
l.className = 'staticFramePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'staticFramePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStaticFramePlanPanel=function renderStaticFramePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('staticFramePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('staticFramePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('staticFramePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'staticFramePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'staticFramePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("panRevealPlanPanel", function(){
(function(){
var panel = document.getElementById('panRevealPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'panRevealPlan-card';
var l = document.createElement('div');
l.className = 'panRevealPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'panRevealPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPanRevealPlanPanel=function renderPanRevealPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('panRevealPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('panRevealPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('panRevealPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'panRevealPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'panRevealPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tiltRevealPlanPanel", function(){
(function(){
var panel = document.getElementById('tiltRevealPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tiltRevealPlan-card';
var l = document.createElement('div');
l.className = 'tiltRevealPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tiltRevealPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTiltRevealPlanPanel=function renderTiltRevealPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tiltRevealPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tiltRevealPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tiltRevealPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tiltRevealPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tiltRevealPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("zoomEmphasisPlanPanel", function(){
(function(){
var panel = document.getElementById('zoomEmphasisPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'zoomEmphasisPlan-card';
var l = document.createElement('div');
l.className = 'zoomEmphasisPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'zoomEmphasisPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderZoomEmphasisPlanPanel=function renderZoomEmphasisPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('zoomEmphasisPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('zoomEmphasisPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('zoomEmphasisPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'zoomEmphasisPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'zoomEmphasisPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rackFocusPlanPanel", function(){
(function(){
var panel = document.getElementById('rackFocusPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rackFocusPlan-card';
var l = document.createElement('div');
l.className = 'rackFocusPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rackFocusPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRackFocusPlanPanel=function renderRackFocusPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rackFocusPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rackFocusPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rackFocusPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rackFocusPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rackFocusPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("threeActStructurePlanPanel", function(){
(function(){
var panel = document.getElementById('threeActStructurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'threeActStructurePlan-card';
var l = document.createElement('div');
l.className = 'threeActStructurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'threeActStructurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderThreeActStructurePlanPanel=function renderThreeActStructurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('threeActStructurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('threeActStructurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('threeActStructurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'threeActStructurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'threeActStructurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("incitingIncidentPlanPanel", function(){
(function(){
var panel = document.getElementById('incitingIncidentPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'incitingIncidentPlan-card';
var l = document.createElement('div');
l.className = 'incitingIncidentPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'incitingIncidentPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIncitingIncidentPlanPanel=function renderIncitingIncidentPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('incitingIncidentPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('incitingIncidentPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('incitingIncidentPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'incitingIncidentPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'incitingIncidentPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("midpointReversalPlanPanel", function(){
(function(){
var panel = document.getElementById('midpointReversalPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'midpointReversalPlan-card';
var l = document.createElement('div');
l.className = 'midpointReversalPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'midpointReversalPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMidpointReversalPlanPanel=function renderMidpointReversalPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('midpointReversalPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('midpointReversalPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('midpointReversalPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'midpointReversalPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'midpointReversalPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("climaxBuildPlanPanel", function(){
(function(){
var panel = document.getElementById('climaxBuildPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'climaxBuildPlan-card';
var l = document.createElement('div');
l.className = 'climaxBuildPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'climaxBuildPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClimaxBuildPlanPanel=function renderClimaxBuildPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('climaxBuildPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('climaxBuildPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('climaxBuildPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'climaxBuildPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'climaxBuildPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("resolutionPayoffPlanPanel", function(){
(function(){
var panel = document.getElementById('resolutionPayoffPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'resolutionPayoffPlan-card';
var l = document.createElement('div');
l.className = 'resolutionPayoffPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'resolutionPayoffPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderResolutionPayoffPlanPanel=function renderResolutionPayoffPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('resolutionPayoffPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('resolutionPayoffPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('resolutionPayoffPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'resolutionPayoffPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'resolutionPayoffPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("setupPayoffPlanPanel", function(){
(function(){
var panel = document.getElementById('setupPayoffPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'setupPayoffPlan-card';
var l = document.createElement('div');
l.className = 'setupPayoffPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'setupPayoffPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSetupPayoffPlanPanel=function renderSetupPayoffPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('setupPayoffPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('setupPayoffPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('setupPayoffPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'setupPayoffPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'setupPayoffPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foreshadowingPlanPanel", function(){
(function(){
var panel = document.getElementById('foreshadowingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foreshadowingPlan-card';
var l = document.createElement('div');
l.className = 'foreshadowingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foreshadowingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderForeshadowingPlanPanel=function renderForeshadowingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foreshadowingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foreshadowingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foreshadowingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foreshadowingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foreshadowingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("redHerringPlanPanel", function(){
(function(){
var panel = document.getElementById('redHerringPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'redHerringPlan-card';
var l = document.createElement('div');
l.className = 'redHerringPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'redHerringPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRedHerringPlanPanel=function renderRedHerringPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('redHerringPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('redHerringPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('redHerringPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'redHerringPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'redHerringPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("characterArcPlanPanel", function(){
(function(){
var panel = document.getElementById('characterArcPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'characterArcPlan-card';
var l = document.createElement('div');
l.className = 'characterArcPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'characterArcPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCharacterArcPlanPanel=function renderCharacterArcPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('characterArcPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('characterArcPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('characterArcPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'characterArcPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'characterArcPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("wantNeedGapPlanPanel", function(){
(function(){
var panel = document.getElementById('wantNeedGapPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'wantNeedGapPlan-card';
var l = document.createElement('div');
l.className = 'wantNeedGapPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'wantNeedGapPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWantNeedGapPlanPanel=function renderWantNeedGapPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('wantNeedGapPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('wantNeedGapPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('wantNeedGapPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'wantNeedGapPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'wantNeedGapPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("themeStatementPlanPanel", function(){
(function(){
var panel = document.getElementById('themeStatementPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'themeStatementPlan-card';
var l = document.createElement('div');
l.className = 'themeStatementPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'themeStatementPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderThemeStatementPlanPanel=function renderThemeStatementPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('themeStatementPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('themeStatementPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('themeStatementPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'themeStatementPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'themeStatementPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("subplotWeavingPlanPanel", function(){
(function(){
var panel = document.getElementById('subplotWeavingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'subplotWeavingPlan-card';
var l = document.createElement('div');
l.className = 'subplotWeavingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'subplotWeavingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSubplotWeavingPlanPanel=function renderSubplotWeavingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('subplotWeavingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('subplotWeavingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('subplotWeavingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'subplotWeavingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'subplotWeavingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("parallelEditingPlanPanel", function(){
(function(){
var panel = document.getElementById('parallelEditingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'parallelEditingPlan-card';
var l = document.createElement('div');
l.className = 'parallelEditingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'parallelEditingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderParallelEditingPlanPanel=function renderParallelEditingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('parallelEditingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('parallelEditingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('parallelEditingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'parallelEditingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'parallelEditingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("crossCuttingPlanPanel", function(){
(function(){
var panel = document.getElementById('crossCuttingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'crossCuttingPlan-card';
var l = document.createElement('div');
l.className = 'crossCuttingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'crossCuttingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrossCuttingPlanPanel=function renderCrossCuttingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('crossCuttingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('crossCuttingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('crossCuttingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'crossCuttingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'crossCuttingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("montageSequencePlanPanel", function(){
(function(){
var panel = document.getElementById('montageSequencePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'montageSequencePlan-card';
var l = document.createElement('div');
l.className = 'montageSequencePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'montageSequencePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMontageSequencePlanPanel=function renderMontageSequencePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('montageSequencePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('montageSequencePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('montageSequencePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'montageSequencePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'montageSequencePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("flashbackStructurePlanPanel", function(){
(function(){
var panel = document.getElementById('flashbackStructurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'flashbackStructurePlan-card';
var l = document.createElement('div');
l.className = 'flashbackStructurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'flashbackStructurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFlashbackStructurePlanPanel=function renderFlashbackStructurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('flashbackStructurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('flashbackStructurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('flashbackStructurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'flashbackStructurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'flashbackStructurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nonlinearTimelinePlanPanel", function(){
(function(){
var panel = document.getElementById('nonlinearTimelinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nonlinearTimelinePlan-card';
var l = document.createElement('div');
l.className = 'nonlinearTimelinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nonlinearTimelinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNonlinearTimelinePlanPanel=function renderNonlinearTimelinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nonlinearTimelinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nonlinearTimelinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nonlinearTimelinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nonlinearTimelinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nonlinearTimelinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("frameNarrativePlanPanel", function(){
(function(){
var panel = document.getElementById('frameNarrativePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'frameNarrativePlan-card';
var l = document.createElement('div');
l.className = 'frameNarrativePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'frameNarrativePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFrameNarrativePlanPanel=function renderFrameNarrativePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('frameNarrativePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('frameNarrativePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('frameNarrativePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'frameNarrativePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'frameNarrativePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("openEndingPlanPanel", function(){
(function(){
var panel = document.getElementById('openEndingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'openEndingPlan-card';
var l = document.createElement('div');
l.className = 'openEndingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'openEndingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOpenEndingPlanPanel=function renderOpenEndingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('openEndingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('openEndingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('openEndingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'openEndingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'openEndingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("twistRevealPlanPanel", function(){
(function(){
var panel = document.getElementById('twistRevealPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'twistRevealPlan-card';
var l = document.createElement('div');
l.className = 'twistRevealPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'twistRevealPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTwistRevealPlanPanel=function renderTwistRevealPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('twistRevealPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('twistRevealPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('twistRevealPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'twistRevealPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'twistRevealPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dramaticIronyPlanPanel", function(){
(function(){
var panel = document.getElementById('dramaticIronyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dramaticIronyPlan-card';
var l = document.createElement('div');
l.className = 'dramaticIronyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dramaticIronyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDramaticIronyPlanPanel=function renderDramaticIronyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dramaticIronyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dramaticIronyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dramaticIronyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dramaticIronyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dramaticIronyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("suspenseDelayPlanPanel", function(){
(function(){
var panel = document.getElementById('suspenseDelayPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'suspenseDelayPlan-card';
var l = document.createElement('div');
l.className = 'suspenseDelayPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'suspenseDelayPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSuspenseDelayPlanPanel=function renderSuspenseDelayPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('suspenseDelayPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('suspenseDelayPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('suspenseDelayPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'suspenseDelayPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'suspenseDelayPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("comicReliefPlanPanel", function(){
(function(){
var panel = document.getElementById('comicReliefPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'comicReliefPlan-card';
var l = document.createElement('div');
l.className = 'comicReliefPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'comicReliefPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderComicReliefPlanPanel=function renderComicReliefPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('comicReliefPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('comicReliefPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('comicReliefPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'comicReliefPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'comicReliefPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("emotionalBeatPlanPanel", function(){
(function(){
var panel = document.getElementById('emotionalBeatPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'emotionalBeatPlan-card';
var l = document.createElement('div');
l.className = 'emotionalBeatPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'emotionalBeatPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEmotionalBeatPlanPanel=function renderEmotionalBeatPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('emotionalBeatPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('emotionalBeatPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('emotionalBeatPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'emotionalBeatPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'emotionalBeatPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("diegeticSoundPlanPanel", function(){
(function(){
var panel = document.getElementById('diegeticSoundPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'diegeticSoundPlan-card';
var l = document.createElement('div');
l.className = 'diegeticSoundPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'diegeticSoundPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDiegeticSoundPlanPanel=function renderDiegeticSoundPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('diegeticSoundPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('diegeticSoundPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('diegeticSoundPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'diegeticSoundPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'diegeticSoundPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nonDiegeticSoundPlanPanel", function(){
(function(){
var panel = document.getElementById('nonDiegeticSoundPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nonDiegeticSoundPlan-card';
var l = document.createElement('div');
l.className = 'nonDiegeticSoundPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nonDiegeticSoundPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNonDiegeticSoundPlanPanel=function renderNonDiegeticSoundPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nonDiegeticSoundPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nonDiegeticSoundPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nonDiegeticSoundPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nonDiegeticSoundPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nonDiegeticSoundPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundBridgeLeadPlanPanel", function(){
(function(){
var panel = document.getElementById('soundBridgeLeadPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundBridgeLeadPlan-card';
var l = document.createElement('div');
l.className = 'soundBridgeLeadPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundBridgeLeadPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundBridgeLeadPlanPanel=function renderSoundBridgeLeadPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundBridgeLeadPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundBridgeLeadPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundBridgeLeadPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundBridgeLeadPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundBridgeLeadPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("soundBridgeLagPlanPanel", function(){
(function(){
var panel = document.getElementById('soundBridgeLagPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'soundBridgeLagPlan-card';
var l = document.createElement('div');
l.className = 'soundBridgeLagPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'soundBridgeLagPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSoundBridgeLagPlanPanel=function renderSoundBridgeLagPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('soundBridgeLagPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('soundBridgeLagPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('soundBridgeLagPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'soundBridgeLagPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'soundBridgeLagPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("silenceBeatPlanPanel", function(){
(function(){
var panel = document.getElementById('silenceBeatPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'silenceBeatPlan-card';
var l = document.createElement('div');
l.className = 'silenceBeatPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'silenceBeatPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSilenceBeatPlanPanel=function renderSilenceBeatPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('silenceBeatPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('silenceBeatPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('silenceBeatPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'silenceBeatPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'silenceBeatPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("roomTonePlanPanel", function(){
(function(){
var panel = document.getElementById('roomTonePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'roomTonePlan-card';
var l = document.createElement('div');
l.className = 'roomTonePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'roomTonePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRoomTonePlanPanel=function renderRoomTonePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('roomTonePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('roomTonePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('roomTonePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'roomTonePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'roomTonePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("perspectiveAudioPlanPanel", function(){
(function(){
var panel = document.getElementById('perspectiveAudioPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'perspectiveAudioPlan-card';
var l = document.createElement('div');
l.className = 'perspectiveAudioPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'perspectiveAudioPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPerspectiveAudioPlanPanel=function renderPerspectiveAudioPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('perspectiveAudioPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('perspectiveAudioPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('perspectiveAudioPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'perspectiveAudioPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'perspectiveAudioPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("offscreenSoundPlanPanel", function(){
(function(){
var panel = document.getElementById('offscreenSoundPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'offscreenSoundPlan-card';
var l = document.createElement('div');
l.className = 'offscreenSoundPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'offscreenSoundPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOffscreenSoundPlanPanel=function renderOffscreenSoundPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('offscreenSoundPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('offscreenSoundPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('offscreenSoundPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'offscreenSoundPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'offscreenSoundPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("motifSoundPlanPanel", function(){
(function(){
var panel = document.getElementById('motifSoundPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'motifSoundPlan-card';
var l = document.createElement('div');
l.className = 'motifSoundPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'motifSoundPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMotifSoundPlanPanel=function renderMotifSoundPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('motifSoundPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('motifSoundPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('motifSoundPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'motifSoundPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'motifSoundPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stingerHitPlanPanel", function(){
(function(){
var panel = document.getElementById('stingerHitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stingerHitPlan-card';
var l = document.createElement('div');
l.className = 'stingerHitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stingerHitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStingerHitPlanPanel=function renderStingerHitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stingerHitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stingerHitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stingerHitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stingerHitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stingerHitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("whooshTransitionPlanPanel", function(){
(function(){
var panel = document.getElementById('whooshTransitionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'whooshTransitionPlan-card';
var l = document.createElement('div');
l.className = 'whooshTransitionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'whooshTransitionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWhooshTransitionPlanPanel=function renderWhooshTransitionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('whooshTransitionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('whooshTransitionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('whooshTransitionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'whooshTransitionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'whooshTransitionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("riserBuildPlanPanel", function(){
(function(){
var panel = document.getElementById('riserBuildPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'riserBuildPlan-card';
var l = document.createElement('div');
l.className = 'riserBuildPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'riserBuildPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRiserBuildPlanPanel=function renderRiserBuildPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('riserBuildPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('riserBuildPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('riserBuildPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'riserBuildPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'riserBuildPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("subDropPlanPanel", function(){
(function(){
var panel = document.getElementById('subDropPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'subDropPlan-card';
var l = document.createElement('div');
l.className = 'subDropPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'subDropPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSubDropPlanPanel=function renderSubDropPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('subDropPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('subDropPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('subDropPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'subDropPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'subDropPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("textureLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('textureLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'textureLayerPlan-card';
var l = document.createElement('div');
l.className = 'textureLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'textureLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTextureLayerPlanPanel=function renderTextureLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('textureLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('textureLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('textureLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'textureLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'textureLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foleySyncPlanPanel", function(){
(function(){
var panel = document.getElementById('foleySyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foleySyncPlan-card';
var l = document.createElement('div');
l.className = 'foleySyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foleySyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFoleySyncPlanPanel=function renderFoleySyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foleySyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foleySyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foleySyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foleySyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foleySyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("clothMovementPlanPanel", function(){
(function(){
var panel = document.getElementById('clothMovementPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'clothMovementPlan-card';
var l = document.createElement('div');
l.className = 'clothMovementPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'clothMovementPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClothMovementPlanPanel=function renderClothMovementPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('clothMovementPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('clothMovementPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('clothMovementPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'clothMovementPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'clothMovementPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("footstepSurfacePlanPanel", function(){
(function(){
var panel = document.getElementById('footstepSurfacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'footstepSurfacePlan-card';
var l = document.createElement('div');
l.className = 'footstepSurfacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'footstepSurfacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFootstepSurfacePlanPanel=function renderFootstepSurfacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('footstepSurfacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('footstepSurfacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('footstepSurfacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'footstepSurfacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'footstepSurfacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("weatherAmbiencePlanPanel", function(){
(function(){
var panel = document.getElementById('weatherAmbiencePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'weatherAmbiencePlan-card';
var l = document.createElement('div');
l.className = 'weatherAmbiencePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'weatherAmbiencePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWeatherAmbiencePlanPanel=function renderWeatherAmbiencePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('weatherAmbiencePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('weatherAmbiencePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('weatherAmbiencePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'weatherAmbiencePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'weatherAmbiencePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("crowdWallaPlanPanel", function(){
(function(){
var panel = document.getElementById('crowdWallaPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'crowdWallaPlan-card';
var l = document.createElement('div');
l.className = 'crowdWallaPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'crowdWallaPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrowdWallaPlanPanel=function renderCrowdWallaPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('crowdWallaPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('crowdWallaPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('crowdWallaPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'crowdWallaPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'crowdWallaPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("animalVocalPlanPanel", function(){
(function(){
var panel = document.getElementById('animalVocalPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'animalVocalPlan-card';
var l = document.createElement('div');
l.className = 'animalVocalPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'animalVocalPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnimalVocalPlanPanel=function renderAnimalVocalPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('animalVocalPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('animalVocalPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('animalVocalPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'animalVocalPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'animalVocalPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mechanicalLoopPlanPanel", function(){
(function(){
var panel = document.getElementById('mechanicalLoopPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mechanicalLoopPlan-card';
var l = document.createElement('div');
l.className = 'mechanicalLoopPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mechanicalLoopPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMechanicalLoopPlanPanel=function renderMechanicalLoopPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mechanicalLoopPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mechanicalLoopPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mechanicalLoopPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mechanicalLoopPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mechanicalLoopPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("waterSoundPlanPanel", function(){
(function(){
var panel = document.getElementById('waterSoundPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'waterSoundPlan-card';
var l = document.createElement('div');
l.className = 'waterSoundPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'waterSoundPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWaterSoundPlanPanel=function renderWaterSoundPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('waterSoundPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('waterSoundPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('waterSoundPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'waterSoundPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'waterSoundPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fireSoundPlanPanel", function(){
(function(){
var panel = document.getElementById('fireSoundPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fireSoundPlan-card';
var l = document.createElement('div');
l.className = 'fireSoundPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fireSoundPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFireSoundPlanPanel=function renderFireSoundPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fireSoundPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fireSoundPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fireSoundPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fireSoundPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fireSoundPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("windGustPlanPanel", function(){
(function(){
var panel = document.getElementById('windGustPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'windGustPlan-card';
var l = document.createElement('div');
l.className = 'windGustPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'windGustPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWindGustPlanPanel=function renderWindGustPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('windGustPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('windGustPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('windGustPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'windGustPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'windGustPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("colorScriptArcPlanPanel", function(){
(function(){
var panel = document.getElementById('colorScriptArcPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'colorScriptArcPlan-card';
var l = document.createElement('div');
l.className = 'colorScriptArcPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'colorScriptArcPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderColorScriptArcPlanPanel=function renderColorScriptArcPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('colorScriptArcPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('colorScriptArcPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('colorScriptArcPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'colorScriptArcPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'colorScriptArcPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("paletteShiftPlanPanel", function(){
(function(){
var panel = document.getElementById('paletteShiftPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'paletteShiftPlan-card';
var l = document.createElement('div');
l.className = 'paletteShiftPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'paletteShiftPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPaletteShiftPlanPanel=function renderPaletteShiftPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('paletteShiftPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('paletteShiftPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('paletteShiftPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'paletteShiftPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'paletteShiftPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("warmCoolContrastPlanPanel", function(){
(function(){
var panel = document.getElementById('warmCoolContrastPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'warmCoolContrastPlan-card';
var l = document.createElement('div');
l.className = 'warmCoolContrastPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'warmCoolContrastPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWarmCoolContrastPlanPanel=function renderWarmCoolContrastPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('warmCoolContrastPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('warmCoolContrastPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('warmCoolContrastPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'warmCoolContrastPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'warmCoolContrastPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("saturationCurvePlanPanel", function(){
(function(){
var panel = document.getElementById('saturationCurvePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'saturationCurvePlan-card';
var l = document.createElement('div');
l.className = 'saturationCurvePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'saturationCurvePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSaturationCurvePlanPanel=function renderSaturationCurvePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('saturationCurvePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('saturationCurvePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('saturationCurvePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'saturationCurvePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'saturationCurvePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("valueStructurePlanPanel", function(){
(function(){
var panel = document.getElementById('valueStructurePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'valueStructurePlan-card';
var l = document.createElement('div');
l.className = 'valueStructurePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'valueStructurePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderValueStructurePlanPanel=function renderValueStructurePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('valueStructurePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('valueStructurePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('valueStructurePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'valueStructurePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'valueStructurePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hueRotationPlanPanel", function(){
(function(){
var panel = document.getElementById('hueRotationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hueRotationPlan-card';
var l = document.createElement('div');
l.className = 'hueRotationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hueRotationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHueRotationPlanPanel=function renderHueRotationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hueRotationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hueRotationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hueRotationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hueRotationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hueRotationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("complementaryPairPlanPanel", function(){
(function(){
var panel = document.getElementById('complementaryPairPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'complementaryPairPlan-card';
var l = document.createElement('div');
l.className = 'complementaryPairPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'complementaryPairPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderComplementaryPairPlanPanel=function renderComplementaryPairPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('complementaryPairPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('complementaryPairPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('complementaryPairPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'complementaryPairPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'complementaryPairPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("analogousHarmonyPlanPanel", function(){
(function(){
var panel = document.getElementById('analogousHarmonyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'analogousHarmonyPlan-card';
var l = document.createElement('div');
l.className = 'analogousHarmonyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'analogousHarmonyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnalogousHarmonyPlanPanel=function renderAnalogousHarmonyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('analogousHarmonyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('analogousHarmonyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('analogousHarmonyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'analogousHarmonyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'analogousHarmonyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("triadicBalancePlanPanel", function(){
(function(){
var panel = document.getElementById('triadicBalancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'triadicBalancePlan-card';
var l = document.createElement('div');
l.className = 'triadicBalancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'triadicBalancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTriadicBalancePlanPanel=function renderTriadicBalancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('triadicBalancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('triadicBalancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('triadicBalancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'triadicBalancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'triadicBalancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("monochromeMoodPlanPanel", function(){
(function(){
var panel = document.getElementById('monochromeMoodPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'monochromeMoodPlan-card';
var l = document.createElement('div');
l.className = 'monochromeMoodPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'monochromeMoodPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMonochromeMoodPlanPanel=function renderMonochromeMoodPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('monochromeMoodPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('monochromeMoodPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('monochromeMoodPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'monochromeMoodPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'monochromeMoodPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("accentColorPlanPanel", function(){
(function(){
var panel = document.getElementById('accentColorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'accentColorPlan-card';
var l = document.createElement('div');
l.className = 'accentColorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'accentColorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAccentColorPlanPanel=function renderAccentColorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('accentColorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('accentColorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('accentColorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'accentColorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'accentColorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("skinToneContinuityPlanPanel", function(){
(function(){
var panel = document.getElementById('skinToneContinuityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'skinToneContinuityPlan-card';
var l = document.createElement('div');
l.className = 'skinToneContinuityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'skinToneContinuityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSkinToneContinuityPlanPanel=function renderSkinToneContinuityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('skinToneContinuityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('skinToneContinuityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('skinToneContinuityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'skinToneContinuityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'skinToneContinuityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("costumePalettePlanPanel", function(){
(function(){
var panel = document.getElementById('costumePalettePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'costumePalettePlan-card';
var l = document.createElement('div');
l.className = 'costumePalettePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'costumePalettePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCostumePalettePlanPanel=function renderCostumePalettePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('costumePalettePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('costumePalettePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('costumePalettePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'costumePalettePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'costumePalettePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("setDressingColorPlanPanel", function(){
(function(){
var panel = document.getElementById('setDressingColorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'setDressingColorPlan-card';
var l = document.createElement('div');
l.className = 'setDressingColorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'setDressingColorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSetDressingColorPlanPanel=function renderSetDressingColorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('setDressingColorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('setDressingColorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('setDressingColorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'setDressingColorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'setDressingColorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lightingColorPlanPanel", function(){
(function(){
var panel = document.getElementById('lightingColorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lightingColorPlan-card';
var l = document.createElement('div');
l.className = 'lightingColorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lightingColorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLightingColorPlanPanel=function renderLightingColorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lightingColorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lightingColorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lightingColorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lightingColorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lightingColorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shadowColorPlanPanel", function(){
(function(){
var panel = document.getElementById('shadowColorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shadowColorPlan-card';
var l = document.createElement('div');
l.className = 'shadowColorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shadowColorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShadowColorPlanPanel=function renderShadowColorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shadowColorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shadowColorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shadowColorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shadowColorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shadowColorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("highlightColorPlanPanel", function(){
(function(){
var panel = document.getElementById('highlightColorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'highlightColorPlan-card';
var l = document.createElement('div');
l.className = 'highlightColorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'highlightColorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHighlightColorPlanPanel=function renderHighlightColorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('highlightColorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('highlightColorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('highlightColorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'highlightColorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'highlightColorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fogColorPlanPanel", function(){
(function(){
var panel = document.getElementById('fogColorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fogColorPlan-card';
var l = document.createElement('div');
l.className = 'fogColorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fogColorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFogColorPlanPanel=function renderFogColorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fogColorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fogColorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fogColorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fogColorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fogColorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("nightPalettePlanPanel", function(){
(function(){
var panel = document.getElementById('nightPalettePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'nightPalettePlan-card';
var l = document.createElement('div');
l.className = 'nightPalettePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'nightPalettePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNightPalettePlanPanel=function renderNightPalettePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('nightPalettePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('nightPalettePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('nightPalettePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'nightPalettePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'nightPalettePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dawnPalettePlanPanel", function(){
(function(){
var panel = document.getElementById('dawnPalettePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dawnPalettePlan-card';
var l = document.createElement('div');
l.className = 'dawnPalettePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dawnPalettePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDawnPalettePlanPanel=function renderDawnPalettePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dawnPalettePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dawnPalettePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dawnPalettePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dawnPalettePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dawnPalettePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("duskPalettePlanPanel", function(){
(function(){
var panel = document.getElementById('duskPalettePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'duskPalettePlan-card';
var l = document.createElement('div');
l.className = 'duskPalettePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'duskPalettePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDuskPalettePlanPanel=function renderDuskPalettePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('duskPalettePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('duskPalettePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('duskPalettePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'duskPalettePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'duskPalettePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("seasonalPalettePlanPanel", function(){
(function(){
var panel = document.getElementById('seasonalPalettePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'seasonalPalettePlan-card';
var l = document.createElement('div');
l.className = 'seasonalPalettePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'seasonalPalettePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSeasonalPalettePlanPanel=function renderSeasonalPalettePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('seasonalPalettePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('seasonalPalettePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('seasonalPalettePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'seasonalPalettePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'seasonalPalettePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("emotionalColorPlanPanel", function(){
(function(){
var panel = document.getElementById('emotionalColorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'emotionalColorPlan-card';
var l = document.createElement('div');
l.className = 'emotionalColorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'emotionalColorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEmotionalColorPlanPanel=function renderEmotionalColorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('emotionalColorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('emotionalColorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('emotionalColorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'emotionalColorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'emotionalColorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("colorContinuityPlanPanel", function(){
(function(){
var panel = document.getElementById('colorContinuityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'colorContinuityPlan-card';
var l = document.createElement('div');
l.className = 'colorContinuityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'colorContinuityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderColorContinuityPlanPanel=function renderColorContinuityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('colorContinuityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('colorContinuityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('colorContinuityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'colorContinuityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'colorContinuityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("silhouetteReadPlanPanel", function(){
(function(){
var panel = document.getElementById('silhouetteReadPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'silhouetteReadPlan-card';
var l = document.createElement('div');
l.className = 'silhouetteReadPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'silhouetteReadPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSilhouetteReadPlanPanel=function renderSilhouetteReadPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('silhouetteReadPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('silhouetteReadPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('silhouetteReadPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'silhouetteReadPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'silhouetteReadPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shapeLanguagePlanPanel", function(){
(function(){
var panel = document.getElementById('shapeLanguagePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shapeLanguagePlan-card';
var l = document.createElement('div');
l.className = 'shapeLanguagePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shapeLanguagePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShapeLanguagePlanPanel=function renderShapeLanguagePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shapeLanguagePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shapeLanguagePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shapeLanguagePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shapeLanguagePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shapeLanguagePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("proportionSystemPlanPanel", function(){
(function(){
var panel = document.getElementById('proportionSystemPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'proportionSystemPlan-card';
var l = document.createElement('div');
l.className = 'proportionSystemPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'proportionSystemPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderProportionSystemPlanPanel=function renderProportionSystemPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('proportionSystemPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('proportionSystemPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('proportionSystemPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'proportionSystemPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'proportionSystemPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("headTurnaroundPlanPanel", function(){
(function(){
var panel = document.getElementById('headTurnaroundPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'headTurnaroundPlan-card';
var l = document.createElement('div');
l.className = 'headTurnaroundPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'headTurnaroundPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHeadTurnaroundPlanPanel=function renderHeadTurnaroundPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('headTurnaroundPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('headTurnaroundPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('headTurnaroundPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'headTurnaroundPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'headTurnaroundPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("expressionSheetPlanPanel", function(){
(function(){
var panel = document.getElementById('expressionSheetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'expressionSheetPlan-card';
var l = document.createElement('div');
l.className = 'expressionSheetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'expressionSheetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderExpressionSheetPlanPanel=function renderExpressionSheetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('expressionSheetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('expressionSheetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('expressionSheetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'expressionSheetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'expressionSheetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("poseSheetPlanPanel", function(){
(function(){
var panel = document.getElementById('poseSheetPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'poseSheetPlan-card';
var l = document.createElement('div');
l.className = 'poseSheetPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'poseSheetPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPoseSheetPlanPanel=function renderPoseSheetPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('poseSheetPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('poseSheetPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('poseSheetPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'poseSheetPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'poseSheetPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("costumeSilhouettePlanPanel", function(){
(function(){
var panel = document.getElementById('costumeSilhouettePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'costumeSilhouettePlan-card';
var l = document.createElement('div');
l.className = 'costumeSilhouettePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'costumeSilhouettePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCostumeSilhouettePlanPanel=function renderCostumeSilhouettePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('costumeSilhouettePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('costumeSilhouettePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('costumeSilhouettePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'costumeSilhouettePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'costumeSilhouettePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hairSilhouettePlanPanel", function(){
(function(){
var panel = document.getElementById('hairSilhouettePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hairSilhouettePlan-card';
var l = document.createElement('div');
l.className = 'hairSilhouettePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hairSilhouettePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHairSilhouettePlanPanel=function renderHairSilhouettePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hairSilhouettePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hairSilhouettePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hairSilhouettePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hairSilhouettePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hairSilhouettePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("accessoryAnchorPlanPanel", function(){
(function(){
var panel = document.getElementById('accessoryAnchorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'accessoryAnchorPlan-card';
var l = document.createElement('div');
l.className = 'accessoryAnchorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'accessoryAnchorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAccessoryAnchorPlanPanel=function renderAccessoryAnchorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('accessoryAnchorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('accessoryAnchorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('accessoryAnchorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'accessoryAnchorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'accessoryAnchorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("colorModelPlanPanel", function(){
(function(){
var panel = document.getElementById('colorModelPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'colorModelPlan-card';
var l = document.createElement('div');
l.className = 'colorModelPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'colorModelPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderColorModelPlanPanel=function renderColorModelPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('colorModelPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('colorModelPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('colorModelPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'colorModelPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'colorModelPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lineWeightPlanPanel", function(){
(function(){
var panel = document.getElementById('lineWeightPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lineWeightPlan-card';
var l = document.createElement('div');
l.className = 'lineWeightPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lineWeightPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLineWeightPlanPanel=function renderLineWeightPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lineWeightPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lineWeightPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lineWeightPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lineWeightPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lineWeightPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("constructionLinePlanPanel", function(){
(function(){
var panel = document.getElementById('constructionLinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'constructionLinePlan-card';
var l = document.createElement('div');
l.className = 'constructionLinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'constructionLinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderConstructionLinePlanPanel=function renderConstructionLinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('constructionLinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('constructionLinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('constructionLinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'constructionLinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'constructionLinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("anatomyProportionPlanPanel", function(){
(function(){
var panel = document.getElementById('anatomyProportionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'anatomyProportionPlan-card';
var l = document.createElement('div');
l.className = 'anatomyProportionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'anatomyProportionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnatomyProportionPlanPanel=function renderAnatomyProportionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('anatomyProportionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('anatomyProportionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('anatomyProportionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'anatomyProportionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'anatomyProportionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("handDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('handDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'handDesignPlan-card';
var l = document.createElement('div');
l.className = 'handDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'handDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHandDesignPlanPanel=function renderHandDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('handDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('handDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('handDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'handDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'handDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("footDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('footDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'footDesignPlan-card';
var l = document.createElement('div');
l.className = 'footDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'footDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFootDesignPlanPanel=function renderFootDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('footDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('footDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('footDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'footDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'footDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("eyeDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('eyeDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'eyeDesignPlan-card';
var l = document.createElement('div');
l.className = 'eyeDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'eyeDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEyeDesignPlanPanel=function renderEyeDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('eyeDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('eyeDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('eyeDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'eyeDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'eyeDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mouthShapePlanPanel", function(){
(function(){
var panel = document.getElementById('mouthShapePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mouthShapePlan-card';
var l = document.createElement('div');
l.className = 'mouthShapePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mouthShapePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMouthShapePlanPanel=function renderMouthShapePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mouthShapePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mouthShapePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mouthShapePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mouthShapePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mouthShapePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ageReadPlanPanel", function(){
(function(){
var panel = document.getElementById('ageReadPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ageReadPlan-card';
var l = document.createElement('div');
l.className = 'ageReadPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ageReadPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAgeReadPlanPanel=function renderAgeReadPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ageReadPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ageReadPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ageReadPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ageReadPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ageReadPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("speciesTraitPlanPanel", function(){
(function(){
var panel = document.getElementById('speciesTraitPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'speciesTraitPlan-card';
var l = document.createElement('div');
l.className = 'speciesTraitPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'speciesTraitPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSpeciesTraitPlanPanel=function renderSpeciesTraitPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('speciesTraitPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('speciesTraitPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('speciesTraitPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'speciesTraitPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'speciesTraitPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("villainDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('villainDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'villainDesignPlan-card';
var l = document.createElement('div');
l.className = 'villainDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'villainDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVillainDesignPlanPanel=function renderVillainDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('villainDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('villainDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('villainDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'villainDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'villainDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("heroDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('heroDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'heroDesignPlan-card';
var l = document.createElement('div');
l.className = 'heroDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'heroDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHeroDesignPlanPanel=function renderHeroDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('heroDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('heroDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('heroDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'heroDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'heroDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sidekickDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('sidekickDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sidekickDesignPlan-card';
var l = document.createElement('div');
l.className = 'sidekickDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sidekickDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSidekickDesignPlanPanel=function renderSidekickDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sidekickDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sidekickDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sidekickDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sidekickDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sidekickDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ensembleDistinctionPlanPanel", function(){
(function(){
var panel = document.getElementById('ensembleDistinctionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ensembleDistinctionPlan-card';
var l = document.createElement('div');
l.className = 'ensembleDistinctionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ensembleDistinctionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEnsembleDistinctionPlanPanel=function renderEnsembleDistinctionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ensembleDistinctionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ensembleDistinctionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ensembleDistinctionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ensembleDistinctionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ensembleDistinctionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("characterConsistencyPlanPanel", function(){
(function(){
var panel = document.getElementById('characterConsistencyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'characterConsistencyPlan-card';
var l = document.createElement('div');
l.className = 'characterConsistencyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'characterConsistencyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCharacterConsistencyPlanPanel=function renderCharacterConsistencyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('characterConsistencyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('characterConsistencyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('characterConsistencyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'characterConsistencyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'characterConsistencyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("setScalePlanPanel", function(){
(function(){
var panel = document.getElementById('setScalePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'setScalePlan-card';
var l = document.createElement('div');
l.className = 'setScalePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'setScalePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSetScalePlanPanel=function renderSetScalePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('setScalePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('setScalePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('setScalePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'setScalePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'setScalePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("locationScoutPlanPanel", function(){
(function(){
var panel = document.getElementById('locationScoutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'locationScoutPlan-card';
var l = document.createElement('div');
l.className = 'locationScoutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'locationScoutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLocationScoutPlanPanel=function renderLocationScoutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('locationScoutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('locationScoutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('locationScoutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'locationScoutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'locationScoutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("architectureStylePlanPanel", function(){
(function(){
var panel = document.getElementById('architectureStylePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'architectureStylePlan-card';
var l = document.createElement('div');
l.className = 'architectureStylePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'architectureStylePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderArchitectureStylePlanPanel=function renderArchitectureStylePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('architectureStylePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('architectureStylePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('architectureStylePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'architectureStylePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'architectureStylePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("interiorLayoutPlanPanel", function(){
(function(){
var panel = document.getElementById('interiorLayoutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'interiorLayoutPlan-card';
var l = document.createElement('div');
l.className = 'interiorLayoutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'interiorLayoutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInteriorLayoutPlanPanel=function renderInteriorLayoutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('interiorLayoutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('interiorLayoutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('interiorLayoutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'interiorLayoutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'interiorLayoutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("propContinuityPlanPanel", function(){
(function(){
var panel = document.getElementById('propContinuityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'propContinuityPlan-card';
var l = document.createElement('div');
l.className = 'propContinuityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'propContinuityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPropContinuityPlanPanel=function renderPropContinuityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('propContinuityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('propContinuityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('propContinuityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'propContinuityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'propContinuityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("signageDesignPlanPanel", function(){
(function(){
var panel = document.getElementById('signageDesignPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'signageDesignPlan-card';
var l = document.createElement('div');
l.className = 'signageDesignPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'signageDesignPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSignageDesignPlanPanel=function renderSignageDesignPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('signageDesignPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('signageDesignPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('signageDesignPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'signageDesignPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'signageDesignPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vegetationDensityPlanPanel", function(){
(function(){
var panel = document.getElementById('vegetationDensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vegetationDensityPlan-card';
var l = document.createElement('div');
l.className = 'vegetationDensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vegetationDensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVegetationDensityPlanPanel=function renderVegetationDensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vegetationDensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vegetationDensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vegetationDensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vegetationDensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vegetationDensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("terrainFormPlanPanel", function(){
(function(){
var panel = document.getElementById('terrainFormPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'terrainFormPlan-card';
var l = document.createElement('div');
l.className = 'terrainFormPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'terrainFormPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTerrainFormPlanPanel=function renderTerrainFormPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('terrainFormPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('terrainFormPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('terrainFormPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'terrainFormPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'terrainFormPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("skylineCompositionPlanPanel", function(){
(function(){
var panel = document.getElementById('skylineCompositionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'skylineCompositionPlan-card';
var l = document.createElement('div');
l.className = 'skylineCompositionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'skylineCompositionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSkylineCompositionPlanPanel=function renderSkylineCompositionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('skylineCompositionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('skylineCompositionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('skylineCompositionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'skylineCompositionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'skylineCompositionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("streetFurniturePlanPanel", function(){
(function(){
var panel = document.getElementById('streetFurniturePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'streetFurniturePlan-card';
var l = document.createElement('div');
l.className = 'streetFurniturePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'streetFurniturePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStreetFurniturePlanPanel=function renderStreetFurniturePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('streetFurniturePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('streetFurniturePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('streetFurniturePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'streetFurniturePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'streetFurniturePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("windowLightPlanPanel", function(){
(function(){
var panel = document.getElementById('windowLightPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'windowLightPlan-card';
var l = document.createElement('div');
l.className = 'windowLightPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'windowLightPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWindowLightPlanPanel=function renderWindowLightPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('windowLightPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('windowLightPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('windowLightPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'windowLightPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'windowLightPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("doorThresholdPlanPanel", function(){
(function(){
var panel = document.getElementById('doorThresholdPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'doorThresholdPlan-card';
var l = document.createElement('div');
l.className = 'doorThresholdPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'doorThresholdPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDoorThresholdPlanPanel=function renderDoorThresholdPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('doorThresholdPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('doorThresholdPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('doorThresholdPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'doorThresholdPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'doorThresholdPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("staircaseFlowPlanPanel", function(){
(function(){
var panel = document.getElementById('staircaseFlowPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'staircaseFlowPlan-card';
var l = document.createElement('div');
l.className = 'staircaseFlowPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'staircaseFlowPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStaircaseFlowPlanPanel=function renderStaircaseFlowPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('staircaseFlowPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('staircaseFlowPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('staircaseFlowPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'staircaseFlowPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'staircaseFlowPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("corridorDepthPlanPanel", function(){
(function(){
var panel = document.getElementById('corridorDepthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'corridorDepthPlan-card';
var l = document.createElement('div');
l.className = 'corridorDepthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'corridorDepthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCorridorDepthPlanPanel=function renderCorridorDepthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('corridorDepthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('corridorDepthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('corridorDepthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'corridorDepthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'corridorDepthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("plazaGatheringPlanPanel", function(){
(function(){
var panel = document.getElementById('plazaGatheringPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'plazaGatheringPlan-card';
var l = document.createElement('div');
l.className = 'plazaGatheringPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'plazaGatheringPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPlazaGatheringPlanPanel=function renderPlazaGatheringPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('plazaGatheringPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('plazaGatheringPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('plazaGatheringPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'plazaGatheringPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'plazaGatheringPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("marketStallPlanPanel", function(){
(function(){
var panel = document.getElementById('marketStallPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'marketStallPlan-card';
var l = document.createElement('div');
l.className = 'marketStallPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'marketStallPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMarketStallPlanPanel=function renderMarketStallPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('marketStallPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('marketStallPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('marketStallPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'marketStallPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'marketStallPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("workshopClutterPlanPanel", function(){
(function(){
var panel = document.getElementById('workshopClutterPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'workshopClutterPlan-card';
var l = document.createElement('div');
l.className = 'workshopClutterPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'workshopClutterPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWorkshopClutterPlanPanel=function renderWorkshopClutterPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('workshopClutterPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('workshopClutterPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('workshopClutterPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'workshopClutterPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'workshopClutterPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shrineFocusPlanPanel", function(){
(function(){
var panel = document.getElementById('shrineFocusPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shrineFocusPlan-card';
var l = document.createElement('div');
l.className = 'shrineFocusPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shrineFocusPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShrineFocusPlanPanel=function renderShrineFocusPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shrineFocusPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shrineFocusPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shrineFocusPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shrineFocusPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shrineFocusPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("bridgeCrossingPlanPanel", function(){
(function(){
var panel = document.getElementById('bridgeCrossingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'bridgeCrossingPlan-card';
var l = document.createElement('div');
l.className = 'bridgeCrossingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'bridgeCrossingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBridgeCrossingPlanPanel=function renderBridgeCrossingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('bridgeCrossingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('bridgeCrossingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('bridgeCrossingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'bridgeCrossingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'bridgeCrossingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("harborMooringPlanPanel", function(){
(function(){
var panel = document.getElementById('harborMooringPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'harborMooringPlan-card';
var l = document.createElement('div');
l.className = 'harborMooringPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'harborMooringPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHarborMooringPlanPanel=function renderHarborMooringPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('harborMooringPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('harborMooringPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('harborMooringPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'harborMooringPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'harborMooringPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("forestCanopyPlanPanel", function(){
(function(){
var panel = document.getElementById('forestCanopyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'forestCanopyPlan-card';
var l = document.createElement('div');
l.className = 'forestCanopyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'forestCanopyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderForestCanopyPlanPanel=function renderForestCanopyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('forestCanopyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('forestCanopyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('forestCanopyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'forestCanopyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'forestCanopyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("desertDunePlanPanel", function(){
(function(){
var panel = document.getElementById('desertDunePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'desertDunePlan-card';
var l = document.createElement('div');
l.className = 'desertDunePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'desertDunePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDesertDunePlanPanel=function renderDesertDunePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('desertDunePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('desertDunePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('desertDunePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'desertDunePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'desertDunePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("snowfieldTrackPlanPanel", function(){
(function(){
var panel = document.getElementById('snowfieldTrackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'snowfieldTrackPlan-card';
var l = document.createElement('div');
l.className = 'snowfieldTrackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'snowfieldTrackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSnowfieldTrackPlanPanel=function renderSnowfieldTrackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('snowfieldTrackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('snowfieldTrackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('snowfieldTrackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'snowfieldTrackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'snowfieldTrackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rainShelterPlanPanel", function(){
(function(){
var panel = document.getElementById('rainShelterPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rainShelterPlan-card';
var l = document.createElement('div');
l.className = 'rainShelterPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rainShelterPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRainShelterPlanPanel=function renderRainShelterPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rainShelterPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rainShelterPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rainShelterPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rainShelterPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rainShelterPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("thirdsGridPlanPanel", function(){
(function(){
var panel = document.getElementById('thirdsGridPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'thirdsGridPlan-card';
var l = document.createElement('div');
l.className = 'thirdsGridPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'thirdsGridPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderThirdsGridPlanPanel=function renderThirdsGridPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('thirdsGridPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('thirdsGridPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('thirdsGridPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'thirdsGridPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'thirdsGridPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("goldenSpiralPlanPanel", function(){
(function(){
var panel = document.getElementById('goldenSpiralPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'goldenSpiralPlan-card';
var l = document.createElement('div');
l.className = 'goldenSpiralPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'goldenSpiralPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGoldenSpiralPlanPanel=function renderGoldenSpiralPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('goldenSpiralPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('goldenSpiralPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('goldenSpiralPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'goldenSpiralPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'goldenSpiralPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("leadingLinePlanPanel", function(){
(function(){
var panel = document.getElementById('leadingLinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'leadingLinePlan-card';
var l = document.createElement('div');
l.className = 'leadingLinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'leadingLinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLeadingLinePlanPanel=function renderLeadingLinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('leadingLinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('leadingLinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('leadingLinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'leadingLinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'leadingLinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("frameWithinFramePlanPanel", function(){
(function(){
var panel = document.getElementById('frameWithinFramePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'frameWithinFramePlan-card';
var l = document.createElement('div');
l.className = 'frameWithinFramePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'frameWithinFramePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFrameWithinFramePlanPanel=function renderFrameWithinFramePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('frameWithinFramePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('frameWithinFramePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('frameWithinFramePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'frameWithinFramePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'frameWithinFramePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("negativeSpacePlanPanel", function(){
(function(){
var panel = document.getElementById('negativeSpacePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'negativeSpacePlan-card';
var l = document.createElement('div');
l.className = 'negativeSpacePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'negativeSpacePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNegativeSpacePlanPanel=function renderNegativeSpacePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('negativeSpacePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('negativeSpacePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('negativeSpacePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'negativeSpacePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'negativeSpacePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("symmetryAxisPlanPanel", function(){
(function(){
var panel = document.getElementById('symmetryAxisPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'symmetryAxisPlan-card';
var l = document.createElement('div');
l.className = 'symmetryAxisPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'symmetryAxisPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSymmetryAxisPlanPanel=function renderSymmetryAxisPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('symmetryAxisPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('symmetryAxisPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('symmetryAxisPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'symmetryAxisPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'symmetryAxisPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("diagonalTensionPlanPanel", function(){
(function(){
var panel = document.getElementById('diagonalTensionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'diagonalTensionPlan-card';
var l = document.createElement('div');
l.className = 'diagonalTensionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'diagonalTensionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDiagonalTensionPlanPanel=function renderDiagonalTensionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('diagonalTensionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('diagonalTensionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('diagonalTensionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'diagonalTensionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'diagonalTensionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("foregroundAnchorPlanPanel", function(){
(function(){
var panel = document.getElementById('foregroundAnchorPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'foregroundAnchorPlan-card';
var l = document.createElement('div');
l.className = 'foregroundAnchorPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'foregroundAnchorPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderForegroundAnchorPlanPanel=function renderForegroundAnchorPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('foregroundAnchorPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('foregroundAnchorPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('foregroundAnchorPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'foregroundAnchorPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'foregroundAnchorPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("backgroundLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('backgroundLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'backgroundLayerPlan-card';
var l = document.createElement('div');
l.className = 'backgroundLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'backgroundLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBackgroundLayerPlanPanel=function renderBackgroundLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('backgroundLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('backgroundLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('backgroundLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'backgroundLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'backgroundLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("eyeLinePlanPanel", function(){
(function(){
var panel = document.getElementById('eyeLinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'eyeLinePlan-card';
var l = document.createElement('div');
l.className = 'eyeLinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'eyeLinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEyeLinePlanPanel=function renderEyeLinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('eyeLinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('eyeLinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('eyeLinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'eyeLinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'eyeLinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("headroomPlanPanel", function(){
(function(){
var panel = document.getElementById('headroomPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'headroomPlan-card';
var l = document.createElement('div');
l.className = 'headroomPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'headroomPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHeadroomPlanPanel=function renderHeadroomPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('headroomPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('headroomPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('headroomPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'headroomPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'headroomPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lookingRoomPlanPanel", function(){
(function(){
var panel = document.getElementById('lookingRoomPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lookingRoomPlan-card';
var l = document.createElement('div');
l.className = 'lookingRoomPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lookingRoomPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLookingRoomPlanPanel=function renderLookingRoomPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lookingRoomPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lookingRoomPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lookingRoomPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lookingRoomPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lookingRoomPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cantedAnglePlanPanel", function(){
(function(){
var panel = document.getElementById('cantedAnglePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cantedAnglePlan-card';
var l = document.createElement('div');
l.className = 'cantedAnglePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cantedAnglePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCantedAnglePlanPanel=function renderCantedAnglePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cantedAnglePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cantedAnglePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cantedAnglePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cantedAnglePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cantedAnglePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lowAngleDominancePlanPanel", function(){
(function(){
var panel = document.getElementById('lowAngleDominancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lowAngleDominancePlan-card';
var l = document.createElement('div');
l.className = 'lowAngleDominancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lowAngleDominancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLowAngleDominancePlanPanel=function renderLowAngleDominancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lowAngleDominancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lowAngleDominancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lowAngleDominancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lowAngleDominancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lowAngleDominancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("highAngleVulnerablePlanPanel", function(){
(function(){
var panel = document.getElementById('highAngleVulnerablePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'highAngleVulnerablePlan-card';
var l = document.createElement('div');
l.className = 'highAngleVulnerablePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'highAngleVulnerablePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHighAngleVulnerablePlanPanel=function renderHighAngleVulnerablePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('highAngleVulnerablePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('highAngleVulnerablePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('highAngleVulnerablePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'highAngleVulnerablePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'highAngleVulnerablePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("overheadTopdownPlanPanel", function(){
(function(){
var panel = document.getElementById('overheadTopdownPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'overheadTopdownPlan-card';
var l = document.createElement('div');
l.className = 'overheadTopdownPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'overheadTopdownPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOverheadTopdownPlanPanel=function renderOverheadTopdownPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('overheadTopdownPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('overheadTopdownPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('overheadTopdownPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'overheadTopdownPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'overheadTopdownPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("overShoulderFramingPlanPanel", function(){
(function(){
var panel = document.getElementById('overShoulderFramingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'overShoulderFramingPlan-card';
var l = document.createElement('div');
l.className = 'overShoulderFramingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'overShoulderFramingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOverShoulderFramingPlanPanel=function renderOverShoulderFramingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('overShoulderFramingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('overShoulderFramingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('overShoulderFramingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'overShoulderFramingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'overShoulderFramingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("twoShotBalancePlanPanel", function(){
(function(){
var panel = document.getElementById('twoShotBalancePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'twoShotBalancePlan-card';
var l = document.createElement('div');
l.className = 'twoShotBalancePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'twoShotBalancePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTwoShotBalancePlanPanel=function renderTwoShotBalancePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('twoShotBalancePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('twoShotBalancePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('twoShotBalancePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'twoShotBalancePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'twoShotBalancePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("groupBlockingPlanPanel", function(){
(function(){
var panel = document.getElementById('groupBlockingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'groupBlockingPlan-card';
var l = document.createElement('div');
l.className = 'groupBlockingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'groupBlockingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGroupBlockingPlanPanel=function renderGroupBlockingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('groupBlockingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('groupBlockingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('groupBlockingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'groupBlockingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'groupBlockingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("depthStagingPlanPanel", function(){
(function(){
var panel = document.getElementById('depthStagingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'depthStagingPlan-card';
var l = document.createElement('div');
l.className = 'depthStagingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'depthStagingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDepthStagingPlanPanel=function renderDepthStagingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('depthStagingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('depthStagingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('depthStagingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'depthStagingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'depthStagingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("silhouetteBacklightPlanPanel", function(){
(function(){
var panel = document.getElementById('silhouetteBacklightPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'silhouetteBacklightPlan-card';
var l = document.createElement('div');
l.className = 'silhouetteBacklightPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'silhouetteBacklightPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSilhouetteBacklightPlanPanel=function renderSilhouetteBacklightPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('silhouetteBacklightPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('silhouetteBacklightPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('silhouetteBacklightPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'silhouetteBacklightPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'silhouetteBacklightPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reflectionCompositionPlanPanel", function(){
(function(){
var panel = document.getElementById('reflectionCompositionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reflectionCompositionPlan-card';
var l = document.createElement('div');
l.className = 'reflectionCompositionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reflectionCompositionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReflectionCompositionPlanPanel=function renderReflectionCompositionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reflectionCompositionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reflectionCompositionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reflectionCompositionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reflectionCompositionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reflectionCompositionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shadowPatternPlanPanel", function(){
(function(){
var panel = document.getElementById('shadowPatternPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shadowPatternPlan-card';
var l = document.createElement('div');
l.className = 'shadowPatternPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shadowPatternPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShadowPatternPlanPanel=function renderShadowPatternPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shadowPatternPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shadowPatternPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shadowPatternPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shadowPatternPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shadowPatternPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("colorBlockCompositionPlanPanel", function(){
(function(){
var panel = document.getElementById('colorBlockCompositionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'colorBlockCompositionPlan-card';
var l = document.createElement('div');
l.className = 'colorBlockCompositionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'colorBlockCompositionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderColorBlockCompositionPlanPanel=function renderColorBlockCompositionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('colorBlockCompositionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('colorBlockCompositionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('colorBlockCompositionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'colorBlockCompositionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'colorBlockCompositionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cutOnActionPlanPanel", function(){
(function(){
var panel = document.getElementById('cutOnActionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cutOnActionPlan-card';
var l = document.createElement('div');
l.className = 'cutOnActionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cutOnActionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCutOnActionPlanPanel=function renderCutOnActionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cutOnActionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cutOnActionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cutOnActionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cutOnActionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cutOnActionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("matchOnActionPlanPanel", function(){
(function(){
var panel = document.getElementById('matchOnActionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'matchOnActionPlan-card';
var l = document.createElement('div');
l.className = 'matchOnActionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'matchOnActionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMatchOnActionPlanPanel=function renderMatchOnActionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('matchOnActionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('matchOnActionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('matchOnActionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'matchOnActionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'matchOnActionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("jumpCutPlanPanel", function(){
(function(){
var panel = document.getElementById('jumpCutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'jumpCutPlan-card';
var l = document.createElement('div');
l.className = 'jumpCutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'jumpCutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderJumpCutPlanPanel=function renderJumpCutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('jumpCutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('jumpCutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('jumpCutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'jumpCutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'jumpCutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("smashCutPlanPanel", function(){
(function(){
var panel = document.getElementById('smashCutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'smashCutPlan-card';
var l = document.createElement('div');
l.className = 'smashCutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'smashCutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSmashCutPlanPanel=function renderSmashCutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('smashCutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('smashCutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('smashCutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'smashCutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'smashCutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("crossCutParallelPlanPanel", function(){
(function(){
var panel = document.getElementById('crossCutParallelPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'crossCutParallelPlan-card';
var l = document.createElement('div');
l.className = 'crossCutParallelPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'crossCutParallelPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrossCutParallelPlanPanel=function renderCrossCutParallelPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('crossCutParallelPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('crossCutParallelPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('crossCutParallelPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'crossCutParallelPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'crossCutParallelPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("parallelActionPlanPanel", function(){
(function(){
var panel = document.getElementById('parallelActionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'parallelActionPlan-card';
var l = document.createElement('div');
l.className = 'parallelActionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'parallelActionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderParallelActionPlanPanel=function renderParallelActionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('parallelActionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('parallelActionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('parallelActionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'parallelActionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'parallelActionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("montagePassagePlanPanel", function(){
(function(){
var panel = document.getElementById('montagePassagePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'montagePassagePlan-card';
var l = document.createElement('div');
l.className = 'montagePassagePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'montagePassagePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMontagePassagePlanPanel=function renderMontagePassagePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('montagePassagePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('montagePassagePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('montagePassagePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'montagePassagePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'montagePassagePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("ellipsisPlanPanel", function(){
(function(){
var panel = document.getElementById('ellipsisPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'ellipsisPlan-card';
var l = document.createElement('div');
l.className = 'ellipsisPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'ellipsisPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEllipsisPlanPanel=function renderEllipsisPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('ellipsisPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('ellipsisPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('ellipsisPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'ellipsisPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'ellipsisPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("insertDetailPlanPanel", function(){
(function(){
var panel = document.getElementById('insertDetailPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'insertDetailPlan-card';
var l = document.createElement('div');
l.className = 'insertDetailPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'insertDetailPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderInsertDetailPlanPanel=function renderInsertDetailPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('insertDetailPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('insertDetailPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('insertDetailPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'insertDetailPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'insertDetailPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cutawayPlanPanel", function(){
(function(){
var panel = document.getElementById('cutawayPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cutawayPlan-card';
var l = document.createElement('div');
l.className = 'cutawayPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cutawayPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCutawayPlanPanel=function renderCutawayPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cutawayPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cutawayPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cutawayPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cutawayPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cutawayPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reactionBeatPlanPanel", function(){
(function(){
var panel = document.getElementById('reactionBeatPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reactionBeatPlan-card';
var l = document.createElement('div');
l.className = 'reactionBeatPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reactionBeatPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReactionBeatPlanPanel=function renderReactionBeatPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reactionBeatPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reactionBeatPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reactionBeatPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reactionBeatPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reactionBeatPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("establishingGeographyPlanPanel", function(){
(function(){
var panel = document.getElementById('establishingGeographyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'establishingGeographyPlan-card';
var l = document.createElement('div');
l.className = 'establishingGeographyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'establishingGeographyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEstablishingGeographyPlanPanel=function renderEstablishingGeographyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('establishingGeographyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('establishingGeographyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('establishingGeographyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'establishingGeographyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'establishingGeographyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("masterCoveragePlanPanel", function(){
(function(){
var panel = document.getElementById('masterCoveragePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'masterCoveragePlan-card';
var l = document.createElement('div');
l.className = 'masterCoveragePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'masterCoveragePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMasterCoveragePlanPanel=function renderMasterCoveragePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('masterCoveragePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('masterCoveragePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('masterCoveragePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'masterCoveragePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'masterCoveragePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("coveragePlanPanel", function(){
(function(){
var panel = document.getElementById('coveragePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'coveragePlan-card';
var l = document.createElement('div');
l.className = 'coveragePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'coveragePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCoveragePlanPanel=function renderCoveragePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('coveragePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('coveragePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('coveragePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'coveragePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'coveragePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("eyelineMatchPlanPanel", function(){
(function(){
var panel = document.getElementById('eyelineMatchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'eyelineMatchPlan-card';
var l = document.createElement('div');
l.className = 'eyelineMatchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'eyelineMatchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEyelineMatchPlanPanel=function renderEyelineMatchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('eyelineMatchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('eyelineMatchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('eyelineMatchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'eyelineMatchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'eyelineMatchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("axisLinePlanPanel", function(){
(function(){
var panel = document.getElementById('axisLinePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'axisLinePlan-card';
var l = document.createElement('div');
l.className = 'axisLinePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'axisLinePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAxisLinePlanPanel=function renderAxisLinePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('axisLinePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('axisLinePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('axisLinePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'axisLinePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'axisLinePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("screenDirectionPlanPanel", function(){
(function(){
var panel = document.getElementById('screenDirectionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'screenDirectionPlan-card';
var l = document.createElement('div');
l.className = 'screenDirectionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'screenDirectionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScreenDirectionPlanPanel=function renderScreenDirectionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('screenDirectionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('screenDirectionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('screenDirectionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'screenDirectionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'screenDirectionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("continuityEditingPlanPanel", function(){
(function(){
var panel = document.getElementById('continuityEditingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'continuityEditingPlan-card';
var l = document.createElement('div');
l.className = 'continuityEditingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'continuityEditingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderContinuityEditingPlanPanel=function renderContinuityEditingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('continuityEditingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('continuityEditingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('continuityEditingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'continuityEditingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'continuityEditingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rhythmicCuttingPlanPanel", function(){
(function(){
var panel = document.getElementById('rhythmicCuttingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rhythmicCuttingPlan-card';
var l = document.createElement('div');
l.className = 'rhythmicCuttingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rhythmicCuttingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRhythmicCuttingPlanPanel=function renderRhythmicCuttingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rhythmicCuttingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rhythmicCuttingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rhythmicCuttingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rhythmicCuttingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rhythmicCuttingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("metricMontagePlanPanel", function(){
(function(){
var panel = document.getElementById('metricMontagePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'metricMontagePlan-card';
var l = document.createElement('div');
l.className = 'metricMontagePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'metricMontagePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMetricMontagePlanPanel=function renderMetricMontagePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('metricMontagePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('metricMontagePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('metricMontagePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'metricMontagePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'metricMontagePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tonalMontagePlanPanel", function(){
(function(){
var panel = document.getElementById('tonalMontagePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tonalMontagePlan-card';
var l = document.createElement('div');
l.className = 'tonalMontagePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tonalMontagePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTonalMontagePlanPanel=function renderTonalMontagePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tonalMontagePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tonalMontagePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tonalMontagePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tonalMontagePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tonalMontagePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("intellectualMontagePlanPanel", function(){
(function(){
var panel = document.getElementById('intellectualMontagePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'intellectualMontagePlan-card';
var l = document.createElement('div');
l.className = 'intellectualMontagePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'intellectualMontagePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIntellectualMontagePlanPanel=function renderIntellectualMontagePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('intellectualMontagePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('intellectualMontagePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('intellectualMontagePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'intellectualMontagePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'intellectualMontagePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("kuleshovEffectPlanPanel", function(){
(function(){
var panel = document.getElementById('kuleshovEffectPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'kuleshovEffectPlan-card';
var l = document.createElement('div');
l.className = 'kuleshovEffectPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'kuleshovEffectPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKuleshovEffectPlanPanel=function renderKuleshovEffectPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('kuleshovEffectPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('kuleshovEffectPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('kuleshovEffectPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'kuleshovEffectPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'kuleshovEffectPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("editingPunctuationPlanPanel", function(){
(function(){
var panel = document.getElementById('editingPunctuationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'editingPunctuationPlan-card';
var l = document.createElement('div');
l.className = 'editingPunctuationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'editingPunctuationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEditingPunctuationPlanPanel=function renderEditingPunctuationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('editingPunctuationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('editingPunctuationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('editingPunctuationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'editingPunctuationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'editingPunctuationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("variableFontAxisPlanPanel", function(){
(function(){
var panel = document.getElementById('variableFontAxisPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'variableFontAxisPlan-card';
var l = document.createElement('div');
l.className = 'variableFontAxisPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'variableFontAxisPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVariableFontAxisPlanPanel=function renderVariableFontAxisPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('variableFontAxisPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('variableFontAxisPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('variableFontAxisPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'variableFontAxisPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'variableFontAxisPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("typedAxisDrivePlanPanel", function(){
(function(){
var panel = document.getElementById('typedAxisDrivePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'typedAxisDrivePlan-card';
var l = document.createElement('div');
l.className = 'typedAxisDrivePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'typedAxisDrivePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTypedAxisDrivePlanPanel=function renderTypedAxisDrivePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('typedAxisDrivePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('typedAxisDrivePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('typedAxisDrivePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'typedAxisDrivePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'typedAxisDrivePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("glyphSelectorWavePlanPanel", function(){
(function(){
var panel = document.getElementById('glyphSelectorWavePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'glyphSelectorWavePlan-card';
var l = document.createElement('div');
l.className = 'glyphSelectorWavePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'glyphSelectorWavePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGlyphSelectorWavePlanPanel=function renderGlyphSelectorWavePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('glyphSelectorWavePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('glyphSelectorWavePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('glyphSelectorWavePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'glyphSelectorWavePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'glyphSelectorWavePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("wordTimingModelPlanPanel", function(){
(function(){
var panel = document.getElementById('wordTimingModelPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'wordTimingModelPlan-card';
var l = document.createElement('div');
l.className = 'wordTimingModelPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'wordTimingModelPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWordTimingModelPlanPanel=function renderWordTimingModelPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('wordTimingModelPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('wordTimingModelPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('wordTimingModelPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'wordTimingModelPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'wordTimingModelPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("karaokeFillPlanPanel", function(){
(function(){
var panel = document.getElementById('karaokeFillPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'karaokeFillPlan-card';
var l = document.createElement('div');
l.className = 'karaokeFillPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'karaokeFillPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKaraokeFillPlanPanel=function renderKaraokeFillPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('karaokeFillPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('karaokeFillPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('karaokeFillPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'karaokeFillPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'karaokeFillPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("beatGridSnapPlanPanel", function(){
(function(){
var panel = document.getElementById('beatGridSnapPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'beatGridSnapPlan-card';
var l = document.createElement('div');
l.className = 'beatGridSnapPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'beatGridSnapPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBeatGridSnapPlanPanel=function renderBeatGridSnapPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('beatGridSnapPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('beatGridSnapPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('beatGridSnapPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'beatGridSnapPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'beatGridSnapPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("glyphEasingBandPlanPanel", function(){
(function(){
var panel = document.getElementById('glyphEasingBandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'glyphEasingBandPlan-card';
var l = document.createElement('div');
l.className = 'glyphEasingBandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'glyphEasingBandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGlyphEasingBandPlanPanel=function renderGlyphEasingBandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('glyphEasingBandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('glyphEasingBandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('glyphEasingBandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'glyphEasingBandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'glyphEasingBandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("kineticTypeLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('kineticTypeLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'kineticTypeLayerPlan-card';
var l = document.createElement('div');
l.className = 'kineticTypeLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'kineticTypeLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKineticTypeLayerPlanPanel=function renderKineticTypeLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('kineticTypeLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('kineticTypeLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('kineticTypeLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'kineticTypeLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'kineticTypeLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("textWallRepeatPlanPanel", function(){
(function(){
var panel = document.getElementById('textWallRepeatPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'textWallRepeatPlan-card';
var l = document.createElement('div');
l.className = 'textWallRepeatPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'textWallRepeatPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTextWallRepeatPlanPanel=function renderTextWallRepeatPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('textWallRepeatPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('textWallRepeatPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('textWallRepeatPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'textWallRepeatPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'textWallRepeatPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("keywordEmphasisPlanPanel", function(){
(function(){
var panel = document.getElementById('keywordEmphasisPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'keywordEmphasisPlan-card';
var l = document.createElement('div');
l.className = 'keywordEmphasisPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'keywordEmphasisPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKeywordEmphasisPlanPanel=function renderKeywordEmphasisPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('keywordEmphasisPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('keywordEmphasisPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('keywordEmphasisPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'keywordEmphasisPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'keywordEmphasisPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lyricLineBreakPlanPanel", function(){
(function(){
var panel = document.getElementById('lyricLineBreakPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lyricLineBreakPlan-card';
var l = document.createElement('div');
l.className = 'lyricLineBreakPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lyricLineBreakPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLyricLineBreakPlanPanel=function renderLyricLineBreakPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lyricLineBreakPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lyricLineBreakPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lyricLineBreakPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lyricLineBreakPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lyricLineBreakPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("subtitleKaraokeSyncPlanPanel", function(){
(function(){
var panel = document.getElementById('subtitleKaraokeSyncPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'subtitleKaraokeSyncPlan-card';
var l = document.createElement('div');
l.className = 'subtitleKaraokeSyncPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'subtitleKaraokeSyncPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSubtitleKaraokeSyncPlanPanel=function renderSubtitleKaraokeSyncPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('subtitleKaraokeSyncPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('subtitleKaraokeSyncPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('subtitleKaraokeSyncPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'subtitleKaraokeSyncPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'subtitleKaraokeSyncPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("typeScaleRhythmPlanPanel", function(){
(function(){
var panel = document.getElementById('typeScaleRhythmPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'typeScaleRhythmPlan-card';
var l = document.createElement('div');
l.className = 'typeScaleRhythmPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'typeScaleRhythmPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTypeScaleRhythmPlanPanel=function renderTypeScaleRhythmPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('typeScaleRhythmPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('typeScaleRhythmPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('typeScaleRhythmPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'typeScaleRhythmPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'typeScaleRhythmPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("trackingKerningPlanPanel", function(){
(function(){
var panel = document.getElementById('trackingKerningPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'trackingKerningPlan-card';
var l = document.createElement('div');
l.className = 'trackingKerningPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'trackingKerningPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTrackingKerningPlanPanel=function renderTrackingKerningPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('trackingKerningPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('trackingKerningPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('trackingKerningPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'trackingKerningPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'trackingKerningPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("baselineGridTypePlanPanel", function(){
(function(){
var panel = document.getElementById('baselineGridTypePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'baselineGridTypePlan-card';
var l = document.createElement('div');
l.className = 'baselineGridTypePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'baselineGridTypePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBaselineGridTypePlanPanel=function renderBaselineGridTypePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('baselineGridTypePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('baselineGridTypePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('baselineGridTypePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'baselineGridTypePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'baselineGridTypePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("verticalTextPlanPanel", function(){
(function(){
var panel = document.getElementById('verticalTextPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'verticalTextPlan-card';
var l = document.createElement('div');
l.className = 'verticalTextPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'verticalTextPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVerticalTextPlanPanel=function renderVerticalTextPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('verticalTextPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('verticalTextPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('verticalTextPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'verticalTextPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'verticalTextPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mixedScriptTypePlanPanel", function(){
(function(){
var panel = document.getElementById('mixedScriptTypePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mixedScriptTypePlan-card';
var l = document.createElement('div');
l.className = 'mixedScriptTypePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mixedScriptTypePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMixedScriptTypePlanPanel=function renderMixedScriptTypePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mixedScriptTypePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mixedScriptTypePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mixedScriptTypePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mixedScriptTypePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mixedScriptTypePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("glyphMorphPlanPanel", function(){
(function(){
var panel = document.getElementById('glyphMorphPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'glyphMorphPlan-card';
var l = document.createElement('div');
l.className = 'glyphMorphPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'glyphMorphPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGlyphMorphPlanPanel=function renderGlyphMorphPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('glyphMorphPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('glyphMorphPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('glyphMorphPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'glyphMorphPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'glyphMorphPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("textOnPathPlanPanel", function(){
(function(){
var panel = document.getElementById('textOnPathPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'textOnPathPlan-card';
var l = document.createElement('div');
l.className = 'textOnPathPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'textOnPathPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTextOnPathPlanPanel=function renderTextOnPathPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('textOnPathPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('textOnPathPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('textOnPathPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'textOnPathPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'textOnPathPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("textMaskRevealPlanPanel", function(){
(function(){
var panel = document.getElementById('textMaskRevealPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'textMaskRevealPlan-card';
var l = document.createElement('div');
l.className = 'textMaskRevealPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'textMaskRevealPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTextMaskRevealPlanPanel=function renderTextMaskRevealPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('textMaskRevealPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('textMaskRevealPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('textMaskRevealPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'textMaskRevealPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'textMaskRevealPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("typeGlitchPlanPanel", function(){
(function(){
var panel = document.getElementById('typeGlitchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'typeGlitchPlan-card';
var l = document.createElement('div');
l.className = 'typeGlitchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'typeGlitchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTypeGlitchPlanPanel=function renderTypeGlitchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('typeGlitchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('typeGlitchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('typeGlitchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'typeGlitchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'typeGlitchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("neonSignTypePlanPanel", function(){
(function(){
var panel = document.getElementById('neonSignTypePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'neonSignTypePlan-card';
var l = document.createElement('div');
l.className = 'neonSignTypePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'neonSignTypePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNeonSignTypePlanPanel=function renderNeonSignTypePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('neonSignTypePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('neonSignTypePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('neonSignTypePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'neonSignTypePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'neonSignTypePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("handwrittenStrokePlanPanel", function(){
(function(){
var panel = document.getElementById('handwrittenStrokePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'handwrittenStrokePlan-card';
var l = document.createElement('div');
l.className = 'handwrittenStrokePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'handwrittenStrokePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHandwrittenStrokePlanPanel=function renderHandwrittenStrokePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('handwrittenStrokePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('handwrittenStrokePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('handwrittenStrokePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'handwrittenStrokePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'handwrittenStrokePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("calligraphyBrushPlanPanel", function(){
(function(){
var panel = document.getElementById('calligraphyBrushPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'calligraphyBrushPlan-card';
var l = document.createElement('div');
l.className = 'calligraphyBrushPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'calligraphyBrushPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCalligraphyBrushPlanPanel=function renderCalligraphyBrushPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('calligraphyBrushPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('calligraphyBrushPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('calligraphyBrushPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'calligraphyBrushPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'calligraphyBrushPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("facialExpressionArcPlanPanel", function(){
(function(){
var panel = document.getElementById('facialExpressionArcPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'facialExpressionArcPlan-card';
var l = document.createElement('div');
l.className = 'facialExpressionArcPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'facialExpressionArcPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFacialExpressionArcPlanPanel=function renderFacialExpressionArcPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('facialExpressionArcPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('facialExpressionArcPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('facialExpressionArcPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'facialExpressionArcPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'facialExpressionArcPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("eyeBlinkRhythmPlanPanel", function(){
(function(){
var panel = document.getElementById('eyeBlinkRhythmPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'eyeBlinkRhythmPlan-card';
var l = document.createElement('div');
l.className = 'eyeBlinkRhythmPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'eyeBlinkRhythmPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEyeBlinkRhythmPlanPanel=function renderEyeBlinkRhythmPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('eyeBlinkRhythmPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('eyeBlinkRhythmPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('eyeBlinkRhythmPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'eyeBlinkRhythmPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'eyeBlinkRhythmPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gazeShiftPlanPanel", function(){
(function(){
var panel = document.getElementById('gazeShiftPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gazeShiftPlan-card';
var l = document.createElement('div');
l.className = 'gazeShiftPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gazeShiftPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGazeShiftPlanPanel=function renderGazeShiftPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gazeShiftPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gazeShiftPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gazeShiftPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gazeShiftPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gazeShiftPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("browExpressionPlanPanel", function(){
(function(){
var panel = document.getElementById('browExpressionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'browExpressionPlan-card';
var l = document.createElement('div');
l.className = 'browExpressionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'browExpressionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBrowExpressionPlanPanel=function renderBrowExpressionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('browExpressionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('browExpressionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('browExpressionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'browExpressionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'browExpressionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mouthShapeVisemePlanPanel", function(){
(function(){
var panel = document.getElementById('mouthShapeVisemePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mouthShapeVisemePlan-card';
var l = document.createElement('div');
l.className = 'mouthShapeVisemePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mouthShapeVisemePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMouthShapeVisemePlanPanel=function renderMouthShapeVisemePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mouthShapeVisemePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mouthShapeVisemePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mouthShapeVisemePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mouthShapeVisemePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mouthShapeVisemePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cheekNoseWrinklePlanPanel", function(){
(function(){
var panel = document.getElementById('cheekNoseWrinklePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cheekNoseWrinklePlan-card';
var l = document.createElement('div');
l.className = 'cheekNoseWrinklePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cheekNoseWrinklePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCheekNoseWrinklePlanPanel=function renderCheekNoseWrinklePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cheekNoseWrinklePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cheekNoseWrinklePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cheekNoseWrinklePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cheekNoseWrinklePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cheekNoseWrinklePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("headTiltEmotionPlanPanel", function(){
(function(){
var panel = document.getElementById('headTiltEmotionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'headTiltEmotionPlan-card';
var l = document.createElement('div');
l.className = 'headTiltEmotionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'headTiltEmotionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHeadTiltEmotionPlanPanel=function renderHeadTiltEmotionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('headTiltEmotionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('headTiltEmotionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('headTiltEmotionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'headTiltEmotionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'headTiltEmotionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("shoulderPosturePlanPanel", function(){
(function(){
var panel = document.getElementById('shoulderPosturePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'shoulderPosturePlan-card';
var l = document.createElement('div');
l.className = 'shoulderPosturePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'shoulderPosturePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderShoulderPosturePlanPanel=function renderShoulderPosturePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('shoulderPosturePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('shoulderPosturePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('shoulderPosturePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'shoulderPosturePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'shoulderPosturePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("handGestureEmphasisPlanPanel", function(){
(function(){
var panel = document.getElementById('handGestureEmphasisPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'handGestureEmphasisPlan-card';
var l = document.createElement('div');
l.className = 'handGestureEmphasisPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'handGestureEmphasisPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHandGestureEmphasisPlanPanel=function renderHandGestureEmphasisPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('handGestureEmphasisPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('handGestureEmphasisPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('handGestureEmphasisPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'handGestureEmphasisPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'handGestureEmphasisPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fingerActingPlanPanel", function(){
(function(){
var panel = document.getElementById('fingerActingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fingerActingPlan-card';
var l = document.createElement('div');
l.className = 'fingerActingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fingerActingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFingerActingPlanPanel=function renderFingerActingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fingerActingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fingerActingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fingerActingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fingerActingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fingerActingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("weightShiftPlanPanel", function(){
(function(){
var panel = document.getElementById('weightShiftPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'weightShiftPlan-card';
var l = document.createElement('div');
l.className = 'weightShiftPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'weightShiftPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWeightShiftPlanPanel=function renderWeightShiftPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('weightShiftPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('weightShiftPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('weightShiftPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'weightShiftPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'weightShiftPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("breathActingPlanPanel", function(){
(function(){
var panel = document.getElementById('breathActingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'breathActingPlan-card';
var l = document.createElement('div');
l.className = 'breathActingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'breathActingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBreathActingPlanPanel=function renderBreathActingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('breathActingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('breathActingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('breathActingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'breathActingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'breathActingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("doubleTakePlanPanel", function(){
(function(){
var panel = document.getElementById('doubleTakePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'doubleTakePlan-card';
var l = document.createElement('div');
l.className = 'doubleTakePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'doubleTakePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDoubleTakePlanPanel=function renderDoubleTakePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('doubleTakePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('doubleTakePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('doubleTakePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'doubleTakePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'doubleTakePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("anticipationHoldPlanPanel", function(){
(function(){
var panel = document.getElementById('anticipationHoldPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'anticipationHoldPlan-card';
var l = document.createElement('div');
l.className = 'anticipationHoldPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'anticipationHoldPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAnticipationHoldPlanPanel=function renderAnticipationHoldPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('anticipationHoldPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('anticipationHoldPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('anticipationHoldPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'anticipationHoldPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'anticipationHoldPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("overshootSettlePlanPanel", function(){
(function(){
var panel = document.getElementById('overshootSettlePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'overshootSettlePlan-card';
var l = document.createElement('div');
l.className = 'overshootSettlePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'overshootSettlePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderOvershootSettlePlanPanel=function renderOvershootSettlePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('overshootSettlePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('overshootSettlePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('overshootSettlePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'overshootSettlePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'overshootSettlePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("followThroughHairPlanPanel", function(){
(function(){
var panel = document.getElementById('followThroughHairPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'followThroughHairPlan-card';
var l = document.createElement('div');
l.className = 'followThroughHairPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'followThroughHairPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFollowThroughHairPlanPanel=function renderFollowThroughHairPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('followThroughHairPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('followThroughHairPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('followThroughHairPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'followThroughHairPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'followThroughHairPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("clothSecondaryPlanPanel", function(){
(function(){
var panel = document.getElementById('clothSecondaryPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'clothSecondaryPlan-card';
var l = document.createElement('div');
l.className = 'clothSecondaryPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'clothSecondaryPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderClothSecondaryPlanPanel=function renderClothSecondaryPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('clothSecondaryPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('clothSecondaryPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('clothSecondaryPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'clothSecondaryPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'clothSecondaryPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("walkCyclePersonalityPlanPanel", function(){
(function(){
var panel = document.getElementById('walkCyclePersonalityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'walkCyclePersonalityPlan-card';
var l = document.createElement('div');
l.className = 'walkCyclePersonalityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'walkCyclePersonalityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWalkCyclePersonalityPlanPanel=function renderWalkCyclePersonalityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('walkCyclePersonalityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('walkCyclePersonalityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('walkCyclePersonalityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'walkCyclePersonalityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'walkCyclePersonalityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("runCycleEnergyPlanPanel", function(){
(function(){
var panel = document.getElementById('runCycleEnergyPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'runCycleEnergyPlan-card';
var l = document.createElement('div');
l.className = 'runCycleEnergyPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'runCycleEnergyPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRunCycleEnergyPlanPanel=function renderRunCycleEnergyPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('runCycleEnergyPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('runCycleEnergyPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('runCycleEnergyPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'runCycleEnergyPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'runCycleEnergyPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("idleMotionPlanPanel", function(){
(function(){
var panel = document.getElementById('idleMotionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'idleMotionPlan-card';
var l = document.createElement('div');
l.className = 'idleMotionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'idleMotionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderIdleMotionPlanPanel=function renderIdleMotionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('idleMotionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('idleMotionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('idleMotionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'idleMotionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'idleMotionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("reactionTimingPlanPanel", function(){
(function(){
var panel = document.getElementById('reactionTimingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'reactionTimingPlan-card';
var l = document.createElement('div');
l.className = 'reactionTimingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'reactionTimingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderReactionTimingPlanPanel=function renderReactionTimingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('reactionTimingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('reactionTimingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('reactionTimingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'reactionTimingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'reactionTimingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("comedyBeatPlanPanel", function(){
(function(){
var panel = document.getElementById('comedyBeatPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'comedyBeatPlan-card';
var l = document.createElement('div');
l.className = 'comedyBeatPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'comedyBeatPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderComedyBeatPlanPanel=function renderComedyBeatPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('comedyBeatPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('comedyBeatPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('comedyBeatPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'comedyBeatPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'comedyBeatPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dramaticPausePlanPanel", function(){
(function(){
var panel = document.getElementById('dramaticPausePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dramaticPausePlan-card';
var l = document.createElement('div');
l.className = 'dramaticPausePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dramaticPausePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDramaticPausePlanPanel=function renderDramaticPausePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dramaticPausePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dramaticPausePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dramaticPausePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dramaticPausePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dramaticPausePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("microExpressionPlanPanel", function(){
(function(){
var panel = document.getElementById('microExpressionPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'microExpressionPlan-card';
var l = document.createElement('div');
l.className = 'microExpressionPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'microExpressionPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMicroExpressionPlanPanel=function renderMicroExpressionPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('microExpressionPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('microExpressionPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('microExpressionPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'microExpressionPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'microExpressionPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("particleEmitterRatePlanPanel", function(){
(function(){
var panel = document.getElementById('particleEmitterRatePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'particleEmitterRatePlan-card';
var l = document.createElement('div');
l.className = 'particleEmitterRatePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'particleEmitterRatePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderParticleEmitterRatePlanPanel=function renderParticleEmitterRatePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('particleEmitterRatePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('particleEmitterRatePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('particleEmitterRatePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'particleEmitterRatePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'particleEmitterRatePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("particleLifetimePlanPanel", function(){
(function(){
var panel = document.getElementById('particleLifetimePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'particleLifetimePlan-card';
var l = document.createElement('div');
l.className = 'particleLifetimePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'particleLifetimePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderParticleLifetimePlanPanel=function renderParticleLifetimePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('particleLifetimePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('particleLifetimePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('particleLifetimePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'particleLifetimePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'particleLifetimePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("particleTurbulencePlanPanel", function(){
(function(){
var panel = document.getElementById('particleTurbulencePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'particleTurbulencePlan-card';
var l = document.createElement('div');
l.className = 'particleTurbulencePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'particleTurbulencePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderParticleTurbulencePlanPanel=function renderParticleTurbulencePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('particleTurbulencePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('particleTurbulencePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('particleTurbulencePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'particleTurbulencePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'particleTurbulencePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("sparkBurstPlanPanel", function(){
(function(){
var panel = document.getElementById('sparkBurstPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'sparkBurstPlan-card';
var l = document.createElement('div');
l.className = 'sparkBurstPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'sparkBurstPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSparkBurstPlanPanel=function renderSparkBurstPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('sparkBurstPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('sparkBurstPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('sparkBurstPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'sparkBurstPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'sparkBurstPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("smokePlumePlanPanel", function(){
(function(){
var panel = document.getElementById('smokePlumePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'smokePlumePlan-card';
var l = document.createElement('div');
l.className = 'smokePlumePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'smokePlumePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSmokePlumePlanPanel=function renderSmokePlumePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('smokePlumePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('smokePlumePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('smokePlumePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'smokePlumePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'smokePlumePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fireFlameShapePlanPanel", function(){
(function(){
var panel = document.getElementById('fireFlameShapePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fireFlameShapePlan-card';
var l = document.createElement('div');
l.className = 'fireFlameShapePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fireFlameShapePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFireFlameShapePlanPanel=function renderFireFlameShapePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fireFlameShapePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fireFlameShapePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fireFlameShapePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fireFlameShapePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fireFlameShapePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("waterSplashPlanPanel", function(){
(function(){
var panel = document.getElementById('waterSplashPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'waterSplashPlan-card';
var l = document.createElement('div');
l.className = 'waterSplashPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'waterSplashPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWaterSplashPlanPanel=function renderWaterSplashPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('waterSplashPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('waterSplashPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('waterSplashPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'waterSplashPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'waterSplashPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dustMotePlanPanel", function(){
(function(){
var panel = document.getElementById('dustMotePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dustMotePlan-card';
var l = document.createElement('div');
l.className = 'dustMotePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dustMotePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDustMotePlanPanel=function renderDustMotePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dustMotePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dustMotePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dustMotePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dustMotePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dustMotePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("snowfallDensityPlanPanel", function(){
(function(){
var panel = document.getElementById('snowfallDensityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'snowfallDensityPlan-card';
var l = document.createElement('div');
l.className = 'snowfallDensityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'snowfallDensityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSnowfallDensityPlanPanel=function renderSnowfallDensityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('snowfallDensityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('snowfallDensityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('snowfallDensityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'snowfallDensityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'snowfallDensityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rainStreakPlanPanel", function(){
(function(){
var panel = document.getElementById('rainStreakPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rainStreakPlan-card';
var l = document.createElement('div');
l.className = 'rainStreakPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rainStreakPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRainStreakPlanPanel=function renderRainStreakPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rainStreakPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rainStreakPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rainStreakPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rainStreakPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rainStreakPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lightningBranchPlanPanel", function(){
(function(){
var panel = document.getElementById('lightningBranchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lightningBranchPlan-card';
var l = document.createElement('div');
l.className = 'lightningBranchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lightningBranchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLightningBranchPlanPanel=function renderLightningBranchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lightningBranchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lightningBranchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lightningBranchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lightningBranchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lightningBranchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("glowBloomRadiusPlanPanel", function(){
(function(){
var panel = document.getElementById('glowBloomRadiusPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'glowBloomRadiusPlan-card';
var l = document.createElement('div');
l.className = 'glowBloomRadiusPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'glowBloomRadiusPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGlowBloomRadiusPlanPanel=function renderGlowBloomRadiusPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('glowBloomRadiusPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('glowBloomRadiusPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('glowBloomRadiusPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'glowBloomRadiusPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'glowBloomRadiusPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("lensFlareStreakPlanPanel", function(){
(function(){
var panel = document.getElementById('lensFlareStreakPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'lensFlareStreakPlan-card';
var l = document.createElement('div');
l.className = 'lensFlareStreakPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'lensFlareStreakPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLensFlareStreakPlanPanel=function renderLensFlareStreakPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('lensFlareStreakPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('lensFlareStreakPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('lensFlareStreakPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'lensFlareStreakPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'lensFlareStreakPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("chromaticAberrationPlanPanel", function(){
(function(){
var panel = document.getElementById('chromaticAberrationPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'chromaticAberrationPlan-card';
var l = document.createElement('div');
l.className = 'chromaticAberrationPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'chromaticAberrationPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderChromaticAberrationPlanPanel=function renderChromaticAberrationPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('chromaticAberrationPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('chromaticAberrationPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('chromaticAberrationPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'chromaticAberrationPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'chromaticAberrationPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("vignetteFalloffPlanPanel", function(){
(function(){
var panel = document.getElementById('vignetteFalloffPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'vignetteFalloffPlan-card';
var l = document.createElement('div');
l.className = 'vignetteFalloffPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'vignetteFalloffPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVignetteFalloffPlanPanel=function renderVignetteFalloffPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('vignetteFalloffPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('vignetteFalloffPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('vignetteFalloffPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'vignetteFalloffPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'vignetteFalloffPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("filmGrainSizePlanPanel", function(){
(function(){
var panel = document.getElementById('filmGrainSizePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'filmGrainSizePlan-card';
var l = document.createElement('div');
l.className = 'filmGrainSizePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'filmGrainSizePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFilmGrainSizePlanPanel=function renderFilmGrainSizePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('filmGrainSizePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('filmGrainSizePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('filmGrainSizePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'filmGrainSizePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'filmGrainSizePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("halationBleedPlanPanel", function(){
(function(){
var panel = document.getElementById('halationBleedPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'halationBleedPlan-card';
var l = document.createElement('div');
l.className = 'halationBleedPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'halationBleedPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHalationBleedPlanPanel=function renderHalationBleedPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('halationBleedPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('halationBleedPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('halationBleedPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'halationBleedPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'halationBleedPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("motionBlurShutterPlanPanel", function(){
(function(){
var panel = document.getElementById('motionBlurShutterPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'motionBlurShutterPlan-card';
var l = document.createElement('div');
l.className = 'motionBlurShutterPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'motionBlurShutterPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMotionBlurShutterPlanPanel=function renderMotionBlurShutterPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('motionBlurShutterPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('motionBlurShutterPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('motionBlurShutterPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'motionBlurShutterPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'motionBlurShutterPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("depthOfFieldBokehPlanPanel", function(){
(function(){
var panel = document.getElementById('depthOfFieldBokehPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'depthOfFieldBokehPlan-card';
var l = document.createElement('div');
l.className = 'depthOfFieldBokehPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'depthOfFieldBokehPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDepthOfFieldBokehPlanPanel=function renderDepthOfFieldBokehPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('depthOfFieldBokehPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('depthOfFieldBokehPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('depthOfFieldBokehPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'depthOfFieldBokehPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'depthOfFieldBokehPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("fogDensityLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('fogDensityLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'fogDensityLayerPlan-card';
var l = document.createElement('div');
l.className = 'fogDensityLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'fogDensityLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFogDensityLayerPlanPanel=function renderFogDensityLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('fogDensityLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('fogDensityLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('fogDensityLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'fogDensityLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'fogDensityLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("godRayShaftPlanPanel", function(){
(function(){
var panel = document.getElementById('godRayShaftPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'godRayShaftPlan-card';
var l = document.createElement('div');
l.className = 'godRayShaftPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'godRayShaftPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGodRayShaftPlanPanel=function renderGodRayShaftPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('godRayShaftPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('godRayShaftPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('godRayShaftPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'godRayShaftPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'godRayShaftPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("magicTrailPlanPanel", function(){
(function(){
var panel = document.getElementById('magicTrailPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'magicTrailPlan-card';
var l = document.createElement('div');
l.className = 'magicTrailPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'magicTrailPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMagicTrailPlanPanel=function renderMagicTrailPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('magicTrailPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('magicTrailPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('magicTrailPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'magicTrailPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'magicTrailPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("energyShockwavePlanPanel", function(){
(function(){
var panel = document.getElementById('energyShockwavePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'energyShockwavePlan-card';
var l = document.createElement('div');
l.className = 'energyShockwavePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'energyShockwavePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderEnergyShockwavePlanPanel=function renderEnergyShockwavePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('energyShockwavePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('energyShockwavePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('energyShockwavePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'energyShockwavePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'energyShockwavePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("portalRimPlanPanel", function(){
(function(){
var panel = document.getElementById('portalRimPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'portalRimPlan-card';
var l = document.createElement('div');
l.className = 'portalRimPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'portalRimPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPortalRimPlanPanel=function renderPortalRimPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('portalRimPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('portalRimPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('portalRimPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'portalRimPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'portalRimPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hoverLiftFeedbackPlanPanel", function(){
(function(){
var panel = document.getElementById('hoverLiftFeedbackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hoverLiftFeedbackPlan-card';
var l = document.createElement('div');
l.className = 'hoverLiftFeedbackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hoverLiftFeedbackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHoverLiftFeedbackPlanPanel=function renderHoverLiftFeedbackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hoverLiftFeedbackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hoverLiftFeedbackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hoverLiftFeedbackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hoverLiftFeedbackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hoverLiftFeedbackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pressScaleFeedbackPlanPanel", function(){
(function(){
var panel = document.getElementById('pressScaleFeedbackPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pressScaleFeedbackPlan-card';
var l = document.createElement('div');
l.className = 'pressScaleFeedbackPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pressScaleFeedbackPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPressScaleFeedbackPlanPanel=function renderPressScaleFeedbackPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pressScaleFeedbackPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pressScaleFeedbackPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pressScaleFeedbackPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pressScaleFeedbackPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pressScaleFeedbackPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("skeletonShimmerPlanPanel", function(){
(function(){
var panel = document.getElementById('skeletonShimmerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'skeletonShimmerPlan-card';
var l = document.createElement('div');
l.className = 'skeletonShimmerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'skeletonShimmerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSkeletonShimmerPlanPanel=function renderSkeletonShimmerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('skeletonShimmerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('skeletonShimmerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('skeletonShimmerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'skeletonShimmerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'skeletonShimmerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("toastSlideInPlanPanel", function(){
(function(){
var panel = document.getElementById('toastSlideInPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'toastSlideInPlan-card';
var l = document.createElement('div');
l.className = 'toastSlideInPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'toastSlideInPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderToastSlideInPlanPanel=function renderToastSlideInPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('toastSlideInPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('toastSlideInPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('toastSlideInPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'toastSlideInPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'toastSlideInPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("modalScaleInPlanPanel", function(){
(function(){
var panel = document.getElementById('modalScaleInPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'modalScaleInPlan-card';
var l = document.createElement('div');
l.className = 'modalScaleInPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'modalScaleInPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderModalScaleInPlanPanel=function renderModalScaleInPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('modalScaleInPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('modalScaleInPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('modalScaleInPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'modalScaleInPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'modalScaleInPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("drawerSwipeDismissPlanPanel", function(){
(function(){
var panel = document.getElementById('drawerSwipeDismissPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'drawerSwipeDismissPlan-card';
var l = document.createElement('div');
l.className = 'drawerSwipeDismissPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'drawerSwipeDismissPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDrawerSwipeDismissPlanPanel=function renderDrawerSwipeDismissPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('drawerSwipeDismissPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('drawerSwipeDismissPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('drawerSwipeDismissPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'drawerSwipeDismissPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'drawerSwipeDismissPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tabIndicatorSlidePlanPanel", function(){
(function(){
var panel = document.getElementById('tabIndicatorSlidePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tabIndicatorSlidePlan-card';
var l = document.createElement('div');
l.className = 'tabIndicatorSlidePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tabIndicatorSlidePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTabIndicatorSlidePlanPanel=function renderTabIndicatorSlidePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tabIndicatorSlidePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tabIndicatorSlidePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tabIndicatorSlidePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tabIndicatorSlidePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tabIndicatorSlidePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("accordionExpandPlanPanel", function(){
(function(){
var panel = document.getElementById('accordionExpandPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'accordionExpandPlan-card';
var l = document.createElement('div');
l.className = 'accordionExpandPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'accordionExpandPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderAccordionExpandPlanPanel=function renderAccordionExpandPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('accordionExpandPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('accordionExpandPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('accordionExpandPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'accordionExpandPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'accordionExpandPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("tooltipFadeDelayPlanPanel", function(){
(function(){
var panel = document.getElementById('tooltipFadeDelayPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'tooltipFadeDelayPlan-card';
var l = document.createElement('div');
l.className = 'tooltipFadeDelayPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'tooltipFadeDelayPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTooltipFadeDelayPlanPanel=function renderTooltipFadeDelayPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('tooltipFadeDelayPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('tooltipFadeDelayPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('tooltipFadeDelayPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'tooltipFadeDelayPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'tooltipFadeDelayPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rippleTouchPlanPanel", function(){
(function(){
var panel = document.getElementById('rippleTouchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rippleTouchPlan-card';
var l = document.createElement('div');
l.className = 'rippleTouchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rippleTouchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRippleTouchPlanPanel=function renderRippleTouchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rippleTouchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rippleTouchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rippleTouchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rippleTouchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rippleTouchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dragGhostOpacityPlanPanel", function(){
(function(){
var panel = document.getElementById('dragGhostOpacityPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dragGhostOpacityPlan-card';
var l = document.createElement('div');
l.className = 'dragGhostOpacityPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dragGhostOpacityPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDragGhostOpacityPlanPanel=function renderDragGhostOpacityPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dragGhostOpacityPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dragGhostOpacityPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dragGhostOpacityPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dragGhostOpacityPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dragGhostOpacityPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("dropTargetHighlightPlanPanel", function(){
(function(){
var panel = document.getElementById('dropTargetHighlightPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'dropTargetHighlightPlan-card';
var l = document.createElement('div');
l.className = 'dropTargetHighlightPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'dropTargetHighlightPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDropTargetHighlightPlanPanel=function renderDropTargetHighlightPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('dropTargetHighlightPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('dropTargetHighlightPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('dropTargetHighlightPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'dropTargetHighlightPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'dropTargetHighlightPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("scrollRevealStaggerPlanPanel", function(){
(function(){
var panel = document.getElementById('scrollRevealStaggerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'scrollRevealStaggerPlan-card';
var l = document.createElement('div');
l.className = 'scrollRevealStaggerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'scrollRevealStaggerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderScrollRevealStaggerPlanPanel=function renderScrollRevealStaggerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('scrollRevealStaggerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('scrollRevealStaggerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('scrollRevealStaggerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'scrollRevealStaggerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'scrollRevealStaggerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("parallaxScrollLayerPlanPanel", function(){
(function(){
var panel = document.getElementById('parallaxScrollLayerPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'parallaxScrollLayerPlan-card';
var l = document.createElement('div');
l.className = 'parallaxScrollLayerPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'parallaxScrollLayerPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderParallaxScrollLayerPlanPanel=function renderParallaxScrollLayerPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('parallaxScrollLayerPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('parallaxScrollLayerPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('parallaxScrollLayerPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'parallaxScrollLayerPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'parallaxScrollLayerPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pullRefreshElasticPlanPanel", function(){
(function(){
var panel = document.getElementById('pullRefreshElasticPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pullRefreshElasticPlan-card';
var l = document.createElement('div');
l.className = 'pullRefreshElasticPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pullRefreshElasticPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPullRefreshElasticPlanPanel=function renderPullRefreshElasticPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pullRefreshElasticPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pullRefreshElasticPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pullRefreshElasticPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pullRefreshElasticPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pullRefreshElasticPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("swipeCardTiltPlanPanel", function(){
(function(){
var panel = document.getElementById('swipeCardTiltPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'swipeCardTiltPlan-card';
var l = document.createElement('div');
l.className = 'swipeCardTiltPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'swipeCardTiltPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderSwipeCardTiltPlanPanel=function renderSwipeCardTiltPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('swipeCardTiltPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('swipeCardTiltPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('swipeCardTiltPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'swipeCardTiltPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'swipeCardTiltPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("pageTransitionSharedPlanPanel", function(){
(function(){
var panel = document.getElementById('pageTransitionSharedPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'pageTransitionSharedPlan-card';
var l = document.createElement('div');
l.className = 'pageTransitionSharedPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'pageTransitionSharedPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPageTransitionSharedPlanPanel=function renderPageTransitionSharedPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('pageTransitionSharedPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('pageTransitionSharedPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('pageTransitionSharedPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'pageTransitionSharedPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'pageTransitionSharedPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("progressBarEasePlanPanel", function(){
(function(){
var panel = document.getElementById('progressBarEasePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'progressBarEasePlan-card';
var l = document.createElement('div');
l.className = 'progressBarEasePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'progressBarEasePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderProgressBarEasePlanPanel=function renderProgressBarEasePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('progressBarEasePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('progressBarEasePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('progressBarEasePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'progressBarEasePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'progressBarEasePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("countUpNumberPlanPanel", function(){
(function(){
var panel = document.getElementById('countUpNumberPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'countUpNumberPlan-card';
var l = document.createElement('div');
l.className = 'countUpNumberPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'countUpNumberPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCountUpNumberPlanPanel=function renderCountUpNumberPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('countUpNumberPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('countUpNumberPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('countUpNumberPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'countUpNumberPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'countUpNumberPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("toggleSwitchSpringPlanPanel", function(){
(function(){
var panel = document.getElementById('toggleSwitchSpringPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'toggleSwitchSpringPlan-card';
var l = document.createElement('div');
l.className = 'toggleSwitchSpringPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'toggleSwitchSpringPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderToggleSwitchSpringPlanPanel=function renderToggleSwitchSpringPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('toggleSwitchSpringPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('toggleSwitchSpringPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('toggleSwitchSpringPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'toggleSwitchSpringPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'toggleSwitchSpringPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("checkboxCheckDrawPlanPanel", function(){
(function(){
var panel = document.getElementById('checkboxCheckDrawPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'checkboxCheckDrawPlan-card';
var l = document.createElement('div');
l.className = 'checkboxCheckDrawPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'checkboxCheckDrawPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCheckboxCheckDrawPlanPanel=function renderCheckboxCheckDrawPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('checkboxCheckDrawPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('checkboxCheckDrawPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('checkboxCheckDrawPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'checkboxCheckDrawPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'checkboxCheckDrawPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("focusRingPulsePlanPanel", function(){
(function(){
var panel = document.getElementById('focusRingPulsePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'focusRingPulsePlan-card';
var l = document.createElement('div');
l.className = 'focusRingPulsePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'focusRingPulsePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderFocusRingPulsePlanPanel=function renderFocusRingPulsePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('focusRingPulsePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('focusRingPulsePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('focusRingPulsePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'focusRingPulsePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'focusRingPulsePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("cursorMagneticPlanPanel", function(){
(function(){
var panel = document.getElementById('cursorMagneticPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'cursorMagneticPlan-card';
var l = document.createElement('div');
l.className = 'cursorMagneticPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'cursorMagneticPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCursorMagneticPlanPanel=function renderCursorMagneticPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('cursorMagneticPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('cursorMagneticPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('cursorMagneticPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'cursorMagneticPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'cursorMagneticPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("loadingSpinnerArcPlanPanel", function(){
(function(){
var panel = document.getElementById('loadingSpinnerArcPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'loadingSpinnerArcPlan-card';
var l = document.createElement('div');
l.className = 'loadingSpinnerArcPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'loadingSpinnerArcPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLoadingSpinnerArcPlanPanel=function renderLoadingSpinnerArcPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('loadingSpinnerArcPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('loadingSpinnerArcPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('loadingSpinnerArcPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'loadingSpinnerArcPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'loadingSpinnerArcPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("voronoiCellPatternPlanPanel", function(){
(function(){
var panel = document.getElementById('voronoiCellPatternPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'voronoiCellPatternPlan-card';
var l = document.createElement('div');
l.className = 'voronoiCellPatternPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'voronoiCellPatternPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderVoronoiCellPatternPlanPanel=function renderVoronoiCellPatternPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('voronoiCellPatternPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('voronoiCellPatternPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('voronoiCellPatternPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'voronoiCellPatternPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'voronoiCellPatternPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("noiseFbmOctavePlanPanel", function(){
(function(){
var panel = document.getElementById('noiseFbmOctavePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'noiseFbmOctavePlan-card';
var l = document.createElement('div');
l.className = 'noiseFbmOctavePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'noiseFbmOctavePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderNoiseFbmOctavePlanPanel=function renderNoiseFbmOctavePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('noiseFbmOctavePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('noiseFbmOctavePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('noiseFbmOctavePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'noiseFbmOctavePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'noiseFbmOctavePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("brickBondPatternPlanPanel", function(){
(function(){
var panel = document.getElementById('brickBondPatternPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'brickBondPatternPlan-card';
var l = document.createElement('div');
l.className = 'brickBondPatternPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'brickBondPatternPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderBrickBondPatternPlanPanel=function renderBrickBondPatternPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('brickBondPatternPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('brickBondPatternPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('brickBondPatternPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'brickBondPatternPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'brickBondPatternPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("herringboneTilePlanPanel", function(){
(function(){
var panel = document.getElementById('herringboneTilePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'herringboneTilePlan-card';
var l = document.createElement('div');
l.className = 'herringboneTilePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'herringboneTilePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHerringboneTilePlanPanel=function renderHerringboneTilePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('herringboneTilePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('herringboneTilePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('herringboneTilePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'herringboneTilePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'herringboneTilePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("hexTileGroutPlanPanel", function(){
(function(){
var panel = document.getElementById('hexTileGroutPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'hexTileGroutPlan-card';
var l = document.createElement('div');
l.className = 'hexTileGroutPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'hexTileGroutPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHexTileGroutPlanPanel=function renderHexTileGroutPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('hexTileGroutPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('hexTileGroutPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('hexTileGroutPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'hexTileGroutPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'hexTileGroutPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("woodGrainRingPlanPanel", function(){
(function(){
var panel = document.getElementById('woodGrainRingPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'woodGrainRingPlan-card';
var l = document.createElement('div');
l.className = 'woodGrainRingPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'woodGrainRingPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWoodGrainRingPlanPanel=function renderWoodGrainRingPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('woodGrainRingPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('woodGrainRingPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('woodGrainRingPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'woodGrainRingPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'woodGrainRingPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("marbleVeinPlanPanel", function(){
(function(){
var panel = document.getElementById('marbleVeinPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'marbleVeinPlan-card';
var l = document.createElement('div');
l.className = 'marbleVeinPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'marbleVeinPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMarbleVeinPlanPanel=function renderMarbleVeinPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('marbleVeinPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('marbleVeinPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('marbleVeinPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'marbleVeinPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'marbleVeinPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("rustPatinaPlanPanel", function(){
(function(){
var panel = document.getElementById('rustPatinaPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'rustPatinaPlan-card';
var l = document.createElement('div');
l.className = 'rustPatinaPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'rustPatinaPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderRustPatinaPlanPanel=function renderRustPatinaPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('rustPatinaPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('rustPatinaPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('rustPatinaPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'rustPatinaPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'rustPatinaPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("crackedEarthPlanPanel", function(){
(function(){
var panel = document.getElementById('crackedEarthPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'crackedEarthPlan-card';
var l = document.createElement('div');
l.className = 'crackedEarthPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'crackedEarthPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderCrackedEarthPlanPanel=function renderCrackedEarthPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('crackedEarthPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('crackedEarthPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('crackedEarthPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'crackedEarthPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'crackedEarthPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("wovenFabricPlanPanel", function(){
(function(){
var panel = document.getElementById('wovenFabricPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'wovenFabricPlan-card';
var l = document.createElement('div');
l.className = 'wovenFabricPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'wovenFabricPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderWovenFabricPlanPanel=function renderWovenFabricPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('wovenFabricPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('wovenFabricPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('wovenFabricPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'wovenFabricPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'wovenFabricPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("knitStitchPlanPanel", function(){
(function(){
var panel = document.getElementById('knitStitchPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'knitStitchPlan-card';
var l = document.createElement('div');
l.className = 'knitStitchPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'knitStitchPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderKnitStitchPlanPanel=function renderKnitStitchPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('knitStitchPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('knitStitchPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('knitStitchPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'knitStitchPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'knitStitchPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("leatherPorePlanPanel", function(){
(function(){
var panel = document.getElementById('leatherPorePlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'leatherPorePlan-card';
var l = document.createElement('div');
l.className = 'leatherPorePlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'leatherPorePlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderLeatherPorePlanPanel=function renderLeatherPorePlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('leatherPorePlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('leatherPorePlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('leatherPorePlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'leatherPorePlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'leatherPorePlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("concreteFormworkPlanPanel", function(){
(function(){
var panel = document.getElementById('concreteFormworkPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'concreteFormworkPlan-card';
var l = document.createElement('div');
l.className = 'concreteFormworkPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'concreteFormworkPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderConcreteFormworkPlanPanel=function renderConcreteFormworkPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('concreteFormworkPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('concreteFormworkPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('concreteFormworkPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'concreteFormworkPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'concreteFormworkPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("terrazzoChipPlanPanel", function(){
(function(){
var panel = document.getElementById('terrazzoChipPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'terrazzoChipPlan-card';
var l = document.createElement('div');
l.className = 'terrazzoChipPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'terrazzoChipPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderTerrazzoChipPlanPanel=function renderTerrazzoChipPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('terrazzoChipPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('terrazzoChipPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('terrazzoChipPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'terrazzoChipPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'terrazzoChipPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("mosaicTesseraPlanPanel", function(){
(function(){
var panel = document.getElementById('mosaicTesseraPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'mosaicTesseraPlan-card';
var l = document.createElement('div');
l.className = 'mosaicTesseraPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'mosaicTesseraPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderMosaicTesseraPlanPanel=function renderMosaicTesseraPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('mosaicTesseraPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('mosaicTesseraPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('mosaicTesseraPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'mosaicTesseraPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'mosaicTesseraPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("damaskMotifPlanPanel", function(){
(function(){
var panel = document.getElementById('damaskMotifPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'damaskMotifPlan-card';
var l = document.createElement('div');
l.className = 'damaskMotifPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'damaskMotifPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderDamaskMotifPlanPanel=function renderDamaskMotifPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('damaskMotifPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('damaskMotifPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('damaskMotifPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'damaskMotifPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'damaskMotifPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("plaidTartanPlanPanel", function(){
(function(){
var panel = document.getElementById('plaidTartanPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'plaidTartanPlan-card';
var l = document.createElement('div');
l.className = 'plaidTartanPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'plaidTartanPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPlaidTartanPlanPanel=function renderPlaidTartanPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('plaidTartanPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('plaidTartanPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('plaidTartanPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'plaidTartanPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'plaidTartanPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("polkaDotGridPlanPanel", function(){
(function(){
var panel = document.getElementById('polkaDotGridPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'polkaDotGridPlan-card';
var l = document.createElement('div');
l.className = 'polkaDotGridPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'polkaDotGridPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderPolkaDotGridPlanPanel=function renderPolkaDotGridPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('polkaDotGridPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('polkaDotGridPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('polkaDotGridPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'polkaDotGridPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'polkaDotGridPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("stripeRhythmPlanPanel", function(){
(function(){
var panel = document.getElementById('stripeRhythmPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'stripeRhythmPlan-card';
var l = document.createElement('div');
l.className = 'stripeRhythmPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'stripeRhythmPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderStripeRhythmPlanPanel=function renderStripeRhythmPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('stripeRhythmPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('stripeRhythmPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('stripeRhythmPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'stripeRhythmPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'stripeRhythmPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("gradientMeshPlanPanel", function(){
(function(){
var panel = document.getElementById('gradientMeshPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'gradientMeshPlan-card';
var l = document.createElement('div');
l.className = 'gradientMeshPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'gradientMeshPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderGradientMeshPlanPanel=function renderGradientMeshPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('gradientMeshPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('gradientMeshPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('gradientMeshPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'gradientMeshPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'gradientMeshPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  reg("halftoneScreenPlanPanel", function(){
(function(){
var panel = document.getElementById('halftoneScreenPlanPanel');
if(!panel)return;
function clearEl(el){
if(!el)return;
if (typeof el.replaceChildren === 'function') { el.replaceChildren(); return; }
while(el.firstChild)el.removeChild(el.firstChild);
}
function makeCard(label,value){
var card = document.createElement('div');
card.className = 'halftoneScreenPlan-card';
var l = document.createElement('div');
l.className = 'halftoneScreenPlan-card-label';
l.textContent=label;
var v = document.createElement('div');
v.className = 'halftoneScreenPlan-card-value';
v.textContent=value;
card.appendChild(l);
card.appendChild(v);
return card;
}
window.renderHalftoneScreenPlanPanel=function renderHalftoneScreenPlanPanel(snapshot){
var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
var status = typeof snap.status === 'string' ? snap.status : 'not_evaluated';
var cards=Array.isArray(snap.cards)? snap.cards : [];
var warnings=Array.isArray(snap.warnings)? snap.warnings : [];
var exemptions=Array.isArray(snap.exemptions)? snap.exemptions : [];
var badge = document.getElementById('halftoneScreenPlanStatusBadge');
if(badge)badge.textContent=status;
var grid = document.getElementById('halftoneScreenPlanSpecGrid');
var cardCount=0;
if(grid){
clearEl(grid);
for(var i=0;i < cards.length;i +=1){
grid.appendChild(makeCard(String(cards[i].label || ''), String(cards[i].value || '')));
cardCount +=1;
}
}
var alertsBox = document.getElementById('halftoneScreenPlanAlertsBox');
if(alertsBox){
clearEl(alertsBox);
for(var w=0;w < warnings.length;w +=1){
var row = document.createElement('div');
row.className = 'halftoneScreenPlan-alert-item';
row.textContent = '[' + (warnings[w].code || 'WARN') + '] ' + (warnings[w].message || '');
alertsBox.appendChild(row);
}
for(var e=0;e < exemptions.length;e +=1){
var er = document.createElement('div');
er.className = 'halftoneScreenPlan-alert-item';
er.textContent = '[EXEMPT:' + (exemptions[e].code || '') + '] ' + (exemptions[e].message || '');
alertsBox.appendChild(er);
}
}
return{status: status,cardCount: cardCount,warningCount: warnings.length,exemptionCount: exemptions.length};
};
})();
  });
  if (typeof window !== 'undefined' && typeof window.__dshRegisterDataShard === 'function') window.__dshRegisterDataShard(2, fns);
})();
