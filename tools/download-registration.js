// A download is released only after the service confirms the request.
// Nothing runs on a page view. Receipts live in this document's memory only.
(() => {
  "use strict";
  const names = {ai4lca:"AI4LCA", "product-lens":"Product Lens", facemotion:"FaceMotion"};
  const receipts = new Map();
  let pending = false;

  const template = `
    <style>
      #mislDownload{--accent:#046e63;--pale:#e5f6f1;--edge:#d5e2e3;--muted:#506774;
        box-sizing:border-box;width:min(680px,calc(100vw - 24px));max-width:none;
        max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);margin:auto;
        padding:0;border:0;border-radius:18px;background:white;color:#162c38;
        box-shadow:0 16px 70px #10213638;overflow:hidden;font:14px/1.45 "Segoe UI",system-ui,sans-serif}
      #mislDownload[data-tool="product-lens"]{--accent:#4051c9;--pale:#edeeff;--edge:#d9dfeb;--muted:#55647b}
      #mislDownload::backdrop{background:#10263780}
      #mislDownload *{box-sizing:border-box}
      #mislDownload [hidden]{display:none!important}
      #mislDownload form{display:flex;flex-direction:column;max-height:inherit;margin:0;padding:0}
      #mislDownload .surveyTop,#mislDownload .surveyBottom{display:flex;align-items:center;
        gap:12px;flex:none;padding:18px 24px}
      #mislDownload .surveyTop{border-bottom:1px solid var(--edge)}
      #mislDownload .surveyTop small{font-size:13px;color:var(--accent);font-weight:650}
      #mislDownload h2,#mislDownload h3,#mislDownload p{margin:0;padding:0;color:inherit}
      #mislDownload h2{font-size:24px;line-height:1.25;letter-spacing:-.025em;font-weight:700}
      #mislDownload h3{font-size:15px;font-weight:650}
      #mislDownload .surveyIcon{width:44px;height:44px;flex:none;border-radius:12px;
        background:var(--pale);color:var(--accent);padding:10px;fill:none;
        stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
      #mislDownload .surveyBody{padding:20px 24px;overflow:auto;overscroll-behavior:contain}
      #mislDownload p{color:var(--muted);font:inherit}
      #mislDownload p+p{margin-top:10px}
      #mislDownload fieldset{border:0;padding:0;margin:0;min-width:0}
      #mislDownload .surveyGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px;margin:18px 0}
      #mislDownload label{display:block;font:inherit;font-weight:600;min-width:0}
      #mislDownload label span,#mislDownload #surveyVersion{font-size:13px;font-weight:400;color:var(--muted)}
      #mislDownload .surveyGrid :is(input,select){display:block;appearance:auto;margin:5px 0 0;width:100%;
        min-width:0;height:42px;color:inherit;background:white;border:1px solid #bdcfd4;
        border-radius:8px;padding:0 10px;font:inherit;font-weight:400}
      #mislDownload .surveyGrid :is(input,select):hover{border-color:var(--accent)}
      #mislDownload #surveyTerms{background:#f6f8fa;border:1px solid var(--edge);border-radius:10px;
        max-height:174px;overflow:auto;padding:14px 16px;font-size:13px;line-height:1.55}
      #mislDownload #surveyVersion{display:block;margin:2px 0 9px}
      #mislDownload .surveyCheck{display:flex;align-items:flex-start;gap:10px;margin-top:12px;
        cursor:pointer;font-weight:450}
      #mislDownload .surveyCheck input{appearance:auto;width:18px;height:18px;flex:none;cursor:pointer;
        margin:1px 0 0;padding:0;box-shadow:none;accent-color:var(--accent)}
      #mislDownload .surveyBottom{border-top:1px solid var(--edge);justify-content:flex-end;padding-block:15px}
      #mislDownload button{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;
        min-height:42px;border-radius:9px;background:white;border:1px solid var(--edge);
        padding:0 15px;margin:0;color:inherit;font:inherit;font-weight:600}
      #mislDownload #surveyClose{margin-left:auto;min-width:42px;padding:0;border:none;
        font-size:26px;font-weight:400;color:var(--muted)}
      #mislDownload button:hover{background:var(--pale)}
      #mislDownload #surveySubmit,#mislDownload #surveyRetry{background:var(--accent);color:white;border-color:transparent}
      #mislDownload :is(#surveyRetry,#surveySubmit):hover{filter:brightness(.92)}
      #mislDownload button:disabled{cursor:not-allowed;opacity:.55}
      #mislDownload :focus-visible{outline:3px solid var(--accent);outline-offset:3px}
      #mislDownload #surveyError{padding:12px;border-radius:8px;background:#fff2eb;color:#833313}
      #mislDownload fieldset:not([hidden])~p:not([hidden]){margin-top:16px}
      @media(max-width:550px){
        #mislDownload .surveyTop,#mislDownload .surveyBody,#mislDownload .surveyBottom{padding:14px 16px}
        #mislDownload .surveyGrid{grid-template-columns:1fr;gap:12px}
        #mislDownload .surveyGrid :is(input,select){font-size:16px}
        #mislDownload #surveyTerms{max-height:none}
        #mislDownload h2{font-size:21px}
        #mislDownload .surveyBottom{gap:8px}
        #mislDownload button{padding-inline:10px}
      }
      @media(max-height:440px){
        #mislDownload .surveyTop,#mislDownload .surveyBottom{padding-block:6px}
        #mislDownload #surveyTerms{max-height:none}
      }
    </style>
    <form id="surveyForm" method="dialog" autocomplete="off">
      <div class="surveyTop">
        <svg class="surveyIcon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3"/>
        </svg>
        <div><small id="surveyName"></small><h2 id="surveyTitle"></h2></div>
        <button type="button" aria-label="Close" id="surveyClose">×</button>
      </div>
      <div class="surveyBody">
        <fieldset id="surveyFields" hidden disabled>
          <p>MIS Lab records your responses and requested file formats for research. Register once for this tool until you reload or close this tab.</p>
          <div class="surveyGrid">
            <label>Email address<input id="surveyEmail" required type="email" maxlength="254" spellcheck="false"></label>
            <label>Role<select id="surveyRole" required></select></label>
            <label>Intended use<select id="surveyPurpose" required></select></label>
            <label>Organization <span>(optional)</span><input id="surveyOrganization" type="text" maxlength="150"></label>
          </div>
          <div id="surveyTerms" role="region" aria-labelledby="surveyHeading" tabindex="0">
            <h3 id="surveyHeading"></h3><small id="surveyVersion"></small>
            <div id="surveyText"></div>
          </div>
          <label class="surveyCheck"><input id="surveyAgreement" type="checkbox" required>I have read and accept the research terms and disclaimer.</label>
          <label class="surveyCheck"><input id="surveyFollowUp" type="checkbox">MIS Lab may contact me for feedback about this tool (optional).</label>
        </fieldset>
        <p role="status" id="surveyStatus" hidden></p>
        <p role="alert" id="surveyError" hidden></p>
      </div>
      <div class="surveyBottom">
        <button id="surveyCancel" type="button">Cancel</button>
        <button id="surveyRetry" type="button" hidden>Try again</button>
        <button id="surveySubmit" type="submit" hidden disabled>Submit and download</button>
      </div>
    </form>`;

  function validEmail(address) {
    const [local, domain, extra] = address.split("@");
    if (!local || !domain || extra !== undefined || local.length > 64 || address.length > 254)
      return false;
    const labels = domain.split(".");
    return /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) && !/^\.|\.$|\.\./.test(local) &&
      labels.length >= 2 && labels.every(part => /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(part));
  }

  function register(tool, format, resolve) {
    const endpoint = "https://api.mislab.ca/downloads/" + tool;
    const dialog = document.createElement("dialog");
    dialog.id = "mislDownload";
    dialog.dataset.tool = tool;
    dialog.setAttribute("aria-labelledby", "surveyName surveyTitle");
    dialog.innerHTML = template;
    const get = name => dialog.querySelector("#survey" + name);
    const fields = get("Fields"), form = get("Form"), email = get("Email");
    const submit = get("Submit"), agree = get("Agreement"), retry = get("Retry");
    const status = get("Status"), error = get("Error");
    let controller, version;
    get("Name").textContent = "MIS Lab · " + names[tool];
    get("Title").textContent = "Download " + format.toUpperCase();

    function finish(allowed) {
      if (!dialog.isConnected) return;
      controller?.abort();
      dialog.close();
      form.reset();
      dialog.remove();
      resolve(allowed);
    }
    function notice(node, message) {
      node.hidden = !message;
      node.textContent = message;
      if (message && !fields.hidden) node.scrollIntoView({block:"nearest"});
    }
    function showTerms(data) {
      const text = s => typeof s === "string" && s.trim().length;
      if (data.tool !== tool || !text(data.title) || !text(data.version) ||
          ![data.roles,data.purposes,data.paragraphs].every(a => Array.isArray(a) && a.length && a.every(text)))
        throw Error();
      version = data.version;
      for (const [name,hint,values] of [["Role","Choose a role",data.roles],["Purpose","Choose a use",data.purposes]]) {
        get(name).replaceChildren(new Option(hint,""), ...values.map(value => new Option(value,value)));
      }
      get("Heading").textContent = data.title;
      get("Version").textContent = "Version " + version;
      get("Text").replaceChildren(...data.paragraphs.map(paragraph => {
        const p = document.createElement("p");
        p.textContent = paragraph;
        return p;
      }));
      agree.checked = get("FollowUp").checked = false;
      fields.hidden = submit.hidden = false;
      fields.disabled = false;
      get("Terms").scrollTop = 0;
      dialog.querySelector(".surveyBody").scrollTop = 0;
      email.focus({preventScroll:true});
    }

    async function send(body) {
      if (controller) return;
      controller = new AbortController();
      const signal = controller.signal;
      const timer = setTimeout(() => controller?.abort(), 90000);
      const slow = setTimeout(() => notice(status,"Connecting to MIS Lab. The service can take a minute to start."), 3000);
      retry.hidden = true;
      submit.disabled = fields.disabled = true;
      notice(error,"");
      notice(status,body ? "Confirming your download…" : "Loading the download form…");
      let stale = false;
      try {
        const response = await fetch(endpoint + (body ? "" : "/terms"), {
          credentials:"omit", redirect:"error", referrerPolicy:"no-referrer", cache:"no-store", signal,
          ...(body ? {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)} : {})
        });
        if (body && response.status === 409) {
          stale = true;
        } else if (!response.ok) {
          throw Object.assign(Error(), {status:response.status});
        } else {
          const data = await response.json();
          if (!dialog.open || signal.aborted) return;
          if (!body) {
            showTerms(data);
          } else if (typeof data.receipt === "string" && data.receipt &&
                     data.disclaimerVersion === (body.disclaimerVersion ?? receipts.get(tool)?.version)) {
            receipts.set(tool,{receipt:data.receipt,version:data.disclaimerVersion});
            finish(true);
          } else {
            throw Error();
          }
        }
      } catch (failure) {
        if (!dialog.open) return;
        retry.hidden = !fields.hidden;
        notice(error, failure.status === 429 ? "Too many requests. Please wait a minute and try again." :
          failure.status === 400 && !fields.hidden ? "Check your email and selections, then try again." :
          "The download service is unavailable. Please try again later. You can keep using this tool.");
      } finally {
        clearTimeout(timer);
        clearTimeout(slow);
        controller = null;
        notice(status,"");
        fields.disabled = fields.hidden;
        submit.disabled = fields.hidden || !agree.checked;
      }
      if (stale && dialog.open) {
        receipts.delete(tool);
        fields.hidden = fields.disabled = submit.hidden = true;
        agree.checked = get("FollowUp").checked = false;
        await send();
        if (!fields.hidden) notice(status,"Please review the current terms and confirm your agreement again.");
      }
    }

    function start() {
      const saved = receipts.get(tool);
      return send(saved ? {format,receipt:saved.receipt} : undefined);
    }
    email.oninput = () => email.setCustomValidity("");
    agree.onchange = () => { submit.disabled = !agree.checked || !!controller; };
    get("Close").onclick = get("Cancel").onclick = () => finish(false);
    dialog.oncancel = event => { event.preventDefault(); finish(false); };
    dialog.onclose = () => finish(false);
    retry.onclick = start;
    form.onsubmit = event => {
      event.preventDefault();
      if (controller || !agree.checked || fields.hidden) return;
      const address = email.value.trim();
      if (!validEmail(address)) {
        email.setCustomValidity("Enter a full email address, such as you@example.org.");
        email.reportValidity();
        return;
      }
      send({format,email:address,role:get("Role").value,purpose:get("Purpose").value,
        organization:get("Organization").value.trim(),disclaimerAccepted:true,
        disclaimerVersion:version,followUp:get("FollowUp").checked});
    };
    document.body.append(dialog);
    dialog.showModal();
    start();
  }

  async function request(tool, format) {
    if (pending || !Object.hasOwn(names,tool) || typeof format !== "string" || !format) return false;
    pending = true;
    try {
      return await new Promise(resolve => register(tool,format,resolve));
    } catch {
      return false;
    } finally {
      pending = false;
    }
  }
  window.MISLDownloads = Object.freeze({request});
})();
