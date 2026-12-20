// Both demo pages use the AI4LCA Professional contact fields and MIS Lab inbox.
(() => {
  const dialog = document.getElementById('request-access');
  const tool = dialog.dataset.tool;
  const page = document.querySelector('link[rel="canonical"]').href;
  const recipient = 'mislab.yang@gmail.com';
  const video = document.querySelector('video');
  const links = document.querySelectorAll('a[href="#request-access"]');

  dialog.innerHTML = `
    <div class="access-head">
      <img src="icon.svg" width="38" height="38" alt="">
      <h2 id="requestTitle" tabindex="-1" autofocus>Request access to <span></span></h2>
      <button class="access-close" type="button" aria-label="Close access request">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19"/></svg>
      </button>
    </div>
    <form method="post" aria-labelledby="requestTitle" aria-describedby="requestPrivacy">
      <fieldset>
        <input id="requestWebsite" name="_honey" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" hidden>
        <label>Full name
          <input id="requestName" type="text" autocomplete="name" required maxlength="100">
        </label>
        <label>Email
          <input id="requestEmail" type="email" autocomplete="email" required maxlength="254" placeholder="you@example.org">
        </label>
        <label>Organization
          <input id="requestOrg" type="text" autocomplete="organization" required maxlength="100">
        </label>
        <label>Role <span>(optional)</span>
          <select id="requestRole">
            <option value="">Select a role</option>
            <option>Student</option>
            <option>Educator</option>
            <option>Researcher</option>
            <option>Designer or engineer</option>
            <option>Maker</option>
            <option>Other</option>
          </select>
        </label>
        <label class="wide">Purpose
          <select id="requestPurpose" required>
            <option value="">Select a purpose</option>
            <option>Research</option>
            <option>Teaching or learning</option>
            <option>Exploring a design</option>
            <option>3D printing a prototype</option>
            <option>Evaluating the software</option>
            <option>Other</option>
          </select>
        </label>
        <label class="wide">Project details <span id="requestOptional">(optional)</span>
          <textarea id="requestGoal" rows="2" maxlength="400" aria-describedby="requestHelp"></textarea>
        </label>
      </fieldset>
      <div class="access-actions">
        <p id="requestPrivacy"><span id="requestHelp"></span>
          <a href="https://formsubmit.co/documentation" target="_blank" rel="noopener noreferrer">FormSubmit</a>
          forwards your request to MIS Lab and keeps it for 30 days.</p>
        <button class="request" id="sendRequest" type="submit">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m21 3-7 18-4-8-8-4zM10 13 21 3"/></svg>
          <span>Submit request</span>
        </button>
      </div>
      <p id="requestResult" role="alert" hidden></p>
    </form>
    <div id="requestSuccess" role="status" hidden>
      <h3 tabindex="-1">Request submitted</h3>
      <p>MIS Lab will review your request and follow up by email.</p>
      <button type="button" class="request">Done</button>
    </div>`;

  const get = id => document.getElementById(id);
  const title = get('requestTitle');
  title.querySelector('span').textContent = tool;
  const form = dialog.querySelector('form');
  const fields = form.querySelector('fieldset');
  const fullName = get('requestName'), email = get('requestEmail'), org = get('requestOrg');
  const role = get('requestRole'), purpose = get('requestPurpose'), goal = get('requestGoal');
  const send = get('sendRequest'), result = get('requestResult'), success = get('requestSuccess');
  const face = tool === 'FaceMotion';
  goal.placeholder = face ? 'What would you like to test in your mask design?'
                          : 'Which assembly would you like to redesign, and why?';
  get('requestHelp').textContent = face ? 'Leave out personal images, scan data and confidential details.'
                                       : 'Leave out confidential details and links to CAD files.';

  function openRequest() {
    video.pause();
    dialog.showModal();
  }
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openRequest();
    });
  }
  dialog.querySelector('.access-close').onclick = () => dialog.close();
  success.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    if (location.hash === '#request-access') {
      history.replaceState(null, '', location.pathname + location.search);
      links[0].focus({preventScroll:true});
    }
    if (!success.hidden) {
      success.hidden = true;
      form.hidden = false;
    }
  });
  function handleLink() {
    if (location.hash === '#request-access' && !dialog.open) openRequest();
  }
  window.addEventListener('hashchange', handleLink);
  handleLink();

  function validate() {
    fullName.setCustomValidity(fullName.value && !fullName.value.trim() ? 'Enter your name.' : '');
    org.setCustomValidity(org.value && !org.value.trim() ? 'Enter your organization.' : '');
    get('requestOptional').hidden = goal.required = purpose.value === 'Other';
    goal.setCustomValidity(goal.required && !goal.value.trim() ? 'Describe the purpose of your request.' : '');
  }
  function error(message) {
    result.textContent = message + ' ' + recipient;
    result.hidden = false;
    if (dialog.open) result.scrollIntoView({block:'nearest'});
  }
  validate();
  form.oninput = () => {
    result.hidden = true;
    validate();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (send.disabled || form.hidden) return;
    validate();
    if (!form.reportValidity()) return;
    if (get('requestWebsite').value) {
      error('Request not sent. Please contact');
      return;
    }
    // Send only the listed fields and canonical page, never query strings or video state.
    const data = {
      tool, name:fullName.value.trim(), email:email.value.trim(), organization:org.value.trim(),
      purpose:purpose.value, _subject:tool + ' access request', _url:page, _honey:''
    };
    if (role.value) data.role = role.value;
    if (goal.value.trim()) data.goal = goal.value.trim();

    result.hidden = true;
    fields.disabled = send.disabled = true;
    send.querySelector('span').textContent = 'Submitting…';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch('https://formsubmit.co/ajax/' + recipient, {
        method:'POST', credentials:'omit', referrerPolicy:'origin', redirect:'error',
        headers:{Accept:'application/json'}, signal:controller.signal, body:new URLSearchParams(data)
      });
      // FormSubmit can also report a rejection in a 200 response.
      const reply = response.ok ? await response.json() : null;
      if (reply?.success !== true && reply?.success !== 'true') throw Error('Submission unconfirmed');
      form.reset();
      validate();
      form.hidden = true;
      success.hidden = false;
      if (dialog.open) success.querySelector('h3').focus();
    } catch {
      error('We couldn’t confirm submission. Try again or contact');
    } finally {
      clearTimeout(timer);
      fields.disabled = send.disabled = false;
      send.querySelector('span').textContent = 'Submit request';
    }
  };
})();
