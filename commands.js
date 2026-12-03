/* global Office, FormatAndSign, ND_LOGO_B64, INC_LOGO_B64 */

var FS_VERSION = "v4";

function notify(item, type, message) {
  message = message + " [" + FS_VERSION + "]";
  try {
    item.notificationMessages.replaceAsync("formatAndSign", {
      type: type,
      message: message.slice(0, 150),
      icon: "Icon.16",
      persistent: false
    });
  } catch (e) { /* ignore */ }
}

/*
 * Signature config from the manifest URL, for people other than the default:
 *   commands.html?v=4&n=Jane%20Doe&l=Senior%20Consultant&l=Team%20%7C%20NetDocuments
 *     &c=O%3A%20801-000-0000&c=Address&e=jane.doe%40netdocuments.com&nd=1&inc=1
 * n = name (bold line), l = lines under the name (repeat), c = contact lines
 * (repeat), e = email (only used to recognize a typed signature),
 * nd / inc = 0 to leave out the NetDocuments or Inc. 5000 logo.
 * No n parameter means the default signature.
 */
function readConfig() {
  try {
    var params = new URLSearchParams(window.location.search);
    var name = params.get("n");
    if (!name) return null;
    return {
      name: name,
      lines: params.getAll("l"),
      contact: params.getAll("c"),
      email: params.get("e") || "",
      ndLogo: params.get("nd") !== "0",
      incLogo: params.get("inc") !== "0"
    };
  } catch (e) {
    return null;
  }
}

var FS_CONFIG = readConfig();

function promisify(fn) {
  return new Promise(function (resolve, reject) {
    fn(function (result) {
      if (result.status === Office.AsyncResultStatus.Succeeded) resolve(result.value);
      else reject(result.error);
    });
  });
}

function ensureInlineImage(item, existing, name, base64) {
  var has = existing.some(function (a) { return a.name === name && a.isInline; });
  if (has) return Promise.resolve();
  return promisify(function (cb) {
    item.addFileAttachmentFromBase64Async(base64, name, { isInline: true }, cb);
  });
}

function formatAndSign(event) {
  var item = Office.context.mailbox.item;
  var done = function () { if (event && event.completed) event.completed(); };

  promisify(function (cb) { item.body.getAsync(Office.CoercionType.Html, cb); })
    .then(function (html) {
      var result = FormatAndSign.transform(html, null, FS_CONFIG);
      if (result.alreadyFormatted) {
        notify(item, "informationalMessage", "This message is already formatted and signed.");
        return null;
      }
      var attachmentsStep = Promise.resolve();
      if (result.addedSignature) {
        attachmentsStep = promisify(function (cb) { item.getAttachmentsAsync(cb); })
          .then(function (existing) {
            var nd = result.ndLogo ? ensureInlineImage(item, existing, FormatAndSign.ND_CID, ND_LOGO_B64) : Promise.resolve();
            return nd.then(function () {
              return result.incLogo ? ensureInlineImage(item, existing, FormatAndSign.INC_CID, INC_LOGO_B64) : null;
            });
          });
      }
      return attachmentsStep.then(function () {
        return promisify(function (cb) {
          item.body.setAsync(result.html, { coercionType: Office.CoercionType.Html }, cb);
        });
      }).then(function () {
        var msg = !result.addedSignature ? "Formatted in Aptos (signature was already there)."
          : result.replacedTypedSignature ? "Formatted in Aptos and typed signature replaced with your signature."
          : "Formatted in Aptos and signature added.";
        notify(item, "informationalMessage", msg);
      });
    })
    .catch(function (err) {
      notify(item, "errorMessage", "Format and Sign failed: " + (err && err.message ? err.message : String(err)));
    })
    .then(done, done);
}

Office.onReady(function () {
  if (Office.actions && Office.actions.associate) {
    Office.actions.associate("formatAndSign", formatAndSign);
  }
});

// Fallback for older clients that look up the function globally.
if (typeof window !== "undefined") window.formatAndSign = formatAndSign;
