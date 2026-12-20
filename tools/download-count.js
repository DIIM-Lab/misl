"use strict";

// Count only the export action. Saving the file remains independent of this request.
window.countMISLExport = function (tool, action) {
  if (!["mislab.ca", "www.mislab.ca"].includes(location.hostname)) return;
  try {
    fetch("https://api.mislab.ca/counts/record", {
      method: "POST",
      body: tool + "/" + action,
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error"
    }).catch(() => {});
  } catch {
    // The report has already been generated. A blocked counter needs no retry.
  }
};
