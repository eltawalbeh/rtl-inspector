/* SPDX-License-Identifier: MIT */
const $ = (id) => document.getElementById(id);
let report = null, tabId = null;
function showStatus(message) { $("status").textContent = message; }
function render() {
  if (!report) return;
  const rows = $("findings"), selection = $("filter").value;
  rows.replaceChildren();
  for (const [severity,id] of [["error","errors"],["warning","warnings"],["info","infos"]])
    $(id).textContent = report.issues.filter(i=>i.severity===severity).length;
  const matches = report.issues.filter(i=>selection==="all"||i.severity===selection);
  if (!matches.length) { const p=document.createElement("p"); p.textContent="No matching findings."; rows.append(p); }
  for (const issue of matches) {
    const card = document.createElement("article"); card.className="issue";
    const badge = document.createElement("span"); badge.className="severity "+issue.severity; badge.textContent=issue.severity;
    const title=document.createElement("h2"); title.textContent=issue.title;
    const fix=document.createElement("p"); fix.textContent=issue.fix;
    const jump=document.createElement("button"); jump.className="jump"; jump.textContent="Locate on page";
    jump.addEventListener("click",async()=>{
      try {
        const [{result}] = await chrome.scripting.executeScript({target:{tabId},func:locateElement,args:[issue.selector]});
        if (!result) showStatus("Element moved or was removed. Scan again.");
        else window.close();
      } catch { showStatus("Cannot locate the element on this tab. Scan again."); }
    });
    card.append(badge,title,fix,jump); rows.append(card);
  }
}
function locateElement(selector) {
  const el=document.querySelector(selector); if(!el) return false;
  el.scrollIntoView({block:"center",inline:"center",behavior:"instant"});
  const r=el.getBoundingClientRect(), marker=document.createElement("div");
  marker.setAttribute("aria-hidden","true");
  Object.assign(marker.style,{position:"fixed",top:r.top+"px",left:r.left+"px",width:r.width+"px",height:r.height+"px",outline:"3px solid #df7b16",background:"rgba(255,178,72,.12)",pointerEvents:"none",zIndex:"2147483647"});
  document.documentElement.append(marker); setTimeout(()=>marker.remove(),2500); return true;
}
$("scan").addEventListener("click",async()=>{
  const button=$("scan"); button.disabled=true; report=null; $("results").hidden=true;
  showStatus("Scanning visible elements…");
  try {
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(!tab?.id) throw Error("No active tab");
    tabId=tab.id;
    const [{result}]=await chrome.scripting.executeScript({target:{tabId},func:scanDocument});
    if(!result) throw Error("No scan result");
    report=result;
    $("results").hidden=false;
    showStatus(result.inspected.toLocaleString()+" elements inspected · "+result.direction.toUpperCase()+(result.truncated?" · Scan limit reached":""));
    render();
  } catch { showStatus("This page cannot be inspected. Open a regular website and try again."); }
  finally { button.disabled=false; }
});
$("filter").addEventListener("change",render);
$("export").addEventListener("click",()=>{
  if(!report) return;
  const blob=new Blob([JSON.stringify(report,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob), link=document.createElement("a");
  link.href=url; link.download="rtl-inspector-report.json"; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
});

