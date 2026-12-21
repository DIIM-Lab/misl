"use strict";

// One user action sends one request. A timeout can occur after FormSubmit has
// accepted the message, so never retry automatically or discard the draft.
window.deliverMISLRequest = async function (recipient, data, showProgress) {
  if (navigator.onLine === false) {
    return "You’re offline. Reconnect and try again or email";
  }

  showProgress("Submitting your request. This may take a few moments.");
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 35000);
  try {
    const response = await fetch("https://formsubmit.co/ajax/" + recipient, {
      method:"POST", credentials:"omit", referrerPolicy:"origin", redirect:"error",
      headers:{Accept:"application/json"}, signal:controller.signal,
      body:new URLSearchParams(data)
    });
    if (response.status === 429) return "Too many requests. Please wait before trying again or email";
    if (response.status >= 500) return "The submission service is temporarily unavailable. For help, email";
    if (!response.ok) return "The submission service declined this request. Check your details or email";
    const reply = await response.json();
    if (reply?.success === true || reply?.success === "true") return null;

    // Some errors come back as HTTP 200. Never display arbitrary relay messages.
    if (/activat|confirm (your|the) (email|address)/i.test(reply?.message)) {
      return "This form is unavailable until MIS Lab activates it. Please email";
    }
    if (reply?.success === false || reply?.success === "false") {
      return "The submission service did not accept this request. Check your details or email";
    }
    return "We couldn’t verify the service response. To check your request, email";
  } catch (error) {
    if (controller.signal.aborted) {
      return "Confirmation timed out. Your request may have arrived. To avoid a duplicate, check with";
    }
    if (error instanceof SyntaxError) return "We couldn’t verify the service response. To check your request, email";
    return "We couldn’t reach the submission service. Check your connection or email";
  } finally {
    clearTimeout(deadline);
  }
};
