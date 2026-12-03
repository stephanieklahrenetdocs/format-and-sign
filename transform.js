/*
 * Format and Sign: pure HTML transform.
 * Formats only the author's own message (everything above the quoted thread)
 * in Aptos and inserts the signature right after the closing line.
 */
(function (root) {
  var FONT = "Aptos,Aptos_EmbeddedFont,Aptos_MSFontService,Calibri,Helvetica,sans-serif";
  var ND_CID = "fs-nd-logo.png";
  var INC_CID = "fs-inc5000.png";
  // Default signature (Stephanie's). Other people pass their own config in the
  // manifest URL; see config.js.
  var DEFAULT_CONFIG = {
    name: "Stephanie Klahre",
    lines: ["Senior Legal Consultant", "AI Value & Services | NetDocuments"],
    contact: ["O: 801-722-6654", "2500 Executive Parkway Suite 300, Lehi, UT 84048"],
    email: "stephanie.klahre@netdocuments.com",
    ndLogo: true,
    incLogo: true
  };
  var CLOSINGS = /^(sincerely|best regards|kind regards|warm regards|regards|best|thank you|thanks|many thanks|cheers)\s*,?$/i;
  var MAX_TYPED_SIG_CHARS = 600;

  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function escHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function normalizeConfig(cfg) {
    cfg = cfg || DEFAULT_CONFIG;
    var c = {
      name: String(cfg.name || "").trim(),
      lines: (cfg.lines || []).filter(Boolean).map(String),
      contact: (cfg.contact || []).filter(Boolean).map(String),
      email: String(cfg.email || "").trim(),
      ndLogo: cfg.ndLogo !== false,
      incLogo: cfg.incLogo !== false
    };
    if (!c.name) return normalizeConfig(DEFAULT_CONFIG);
    var parts = c.name.split(/\s+/);
    var first = escRe(parts[0]);
    var restOfName = parts.slice(1).map(escRe).join("\\s+");
    // A typed (plain text) signature starts with the name, e.g. "Jane Doe" or
    // "Jane Doe - Senior Consultant, NetDocuments", or just the first name.
    c.nameLine = new RegExp("^" + first + (restOfName ? "(\\s+" + restOfName + ")?" : "") + "(?![\\w.@])", "i");
    var hints = ["netdocuments"];
    c.lines.concat(c.contact).forEach(function (l) {
      hints.push(escRe(l));
      l.split(/[|,]/).forEach(function (piece) { if (piece.trim().length > 3) hints.push(escRe(piece.trim())); });
      var digits = l.match(/\d[\d\s().-]{6,}\d/);
      if (digits) hints.push(escRe(digits[0]));
    });
    if (c.email) hints.push(escRe(c.email.split("@")[0]) + "@");
    hints.push("consultant", "manager", "director", "engineer", "specialist", "partner");
    c.hints = new RegExp("(" + hints.join("|") + ")", "i");
    return c;
  }

  function norm(s) {
    return (s || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }

  function p(text, bold) {
    var inner = bold ? "<b>" + text + "</b>" : text;
    return '<p style="margin:0in;font-family:Aptos,sans-serif;font-size:12pt">' + inner + "</p>";
  }

  function signatureHtml(c) {
    var tdL = 'style="padding:0in 5.4pt;vertical-align:top;width:99pt';
    var tdR = 'style="padding:0in;vertical-align:top;width:327.25pt';
    var top = p(escHtml(c.name), true) + c.lines.map(function (l) { return p(escHtml(l)); }).join("");
    var bottom = c.contact.map(function (l) { return p(escHtml(l)); }).join("");
    var spacer = '<div style="font-family:' + FONT + ';font-size:11pt;color:rgb(0,0,0)"><br></div>';
    if (!c.ndLogo && !c.incLogo) {
      return '<div class="fs-signature">' + spacer + top + bottom + p("&nbsp;") + "</div>";
    }
    var ndCell = c.ndLogo
      ? '<p style="margin:0in;font-family:Aptos,sans-serif;font-size:12pt">' +
        '<a href="https://www.netdocuments.com/" style="color:rgb(0,0,0)">' +
        '<img src="cid:' + ND_CID + '" width="70" height="57" alt="NetDocuments" style="border:0;width:70px;height:57px"></a></p>'
      : p("&nbsp;");
    var incCell = c.incLogo
      ? '<p style="margin:0in;font-family:Aptos,sans-serif;font-size:12pt">' +
        '<a href="https://www.inc.com/inc5000/2022" style="color:rgb(0,0,0)">' +
        '<img src="cid:' + INC_CID + '" width="60" height="60" alt="Inc. 5000" style="border:0;width:60px;height:60px"></a></p>'
      : p("&nbsp;");
    var rows =
      "<tr><td " + tdL + ';height:36.45pt">' + ndCell + "</td><td " + tdR + ';height:36.45pt">' + top + "</td></tr>";
    if (bottom || c.incLogo) {
      rows +=
        "<tr><td " + tdL + ';height:1pt">' + p("&nbsp;") + "</td><td " + tdR + ';height:1pt">' + p("&nbsp;") + "</td></tr>" +
        "<tr><td " + tdL + '">' + incCell + "</td><td " + tdR + '">' + (bottom || p("&nbsp;")) + "</td></tr>";
    }
    return (
      '<div class="fs-signature">' + spacer +
      '<table style="box-sizing:border-box;border-collapse:collapse;border-spacing:0px"><tbody>' +
      rows + "</tbody></table>" + p("&nbsp;") + "</div>"
    );
  }

  // First node that starts the quoted thread (reply/forward header or separator).
  function findBoundary(body) {
    return body.querySelector(
      '[id*="appendonsend"], [id*="divRplyFwdMsg"], [id*="RplyFwdMsg"], hr, blockquote[type="cite"]'
    );
  }

  function alreadyFormattedAbove(body, boundary) {
    var marked = body.querySelectorAll(".fs-mine");
    for (var i = 0; i < marked.length; i++) {
      if (!boundary) return true;
      if (marked[i].contains(boundary)) return true;
      if (boundary.compareDocumentPosition(marked[i]) & 2 /* PRECEDING */) return true;
    }
    return false;
  }

  function isBlock(el) {
    return el && el.nodeType === 1 && /^(DIV|P|LI|TD|H[1-6])$/.test(el.tagName);
  }

  function findClosing(wrapper) {
    var walker = wrapper.ownerDocument.createTreeWalker(wrapper, 4 /* SHOW_TEXT */, null);
    var found = null, n;
    while ((n = walker.nextNode())) {
      if (CLOSINGS.test(n.nodeValue.replace(/ /g, " ").trim())) found = n; // keep last match
    }
    if (!found) return null;
    var el = found.parentNode;
    while (el && el !== wrapper && !isBlock(el)) el = el.parentNode;
    return el && el !== wrapper ? el : found;
  }

  function stripTrailingBreaks(wrapper) {
    var last = wrapper.lastChild;
    while (last) {
      var isEmptyText = last.nodeType === 3 && !last.nodeValue.trim();
      var isBr = last.nodeType === 1 && last.tagName === "BR";
      var isEmptyDiv = last.nodeType === 1 && /^(DIV|P)$/.test(last.tagName) &&
        !last.textContent.replace(/ /g, "").trim() && !last.querySelector("img,table");
      if (!(isEmptyText || isBr || isEmptyDiv)) break;
      wrapper.removeChild(last);
      last = wrapper.lastChild;
    }
  }

  // The real signature is a table (with logos); a typed one is text only.
  function hasRealSignature(wrapper, c) {
    if (wrapper.querySelector(".fs-signature")) return true;
    var marker = c.lines[c.lines.length - 1] || c.name;
    return norm(wrapper.textContent).indexOf(norm(marker)) !== -1 &&
      norm(wrapper.textContent).indexOf(norm(c.name)) !== -1 &&
      !!wrapper.querySelector(c.ndLogo || c.incLogo ? "img" : "table");
  }

  function nearestBlock(node, wrapper) {
    var el = node.parentNode;
    while (el && el !== wrapper && !isBlock(el)) el = el.parentNode;
    return el || wrapper;
  }

  // Removes empty text, <br> and empty blocks from the end of an element, recursively.
  function trimTrailing(el) {
    var last = el.lastChild;
    while (last) {
      if (last.nodeType === 3 && !norm(last.nodeValue)) { el.removeChild(last); }
      else if (last.nodeType === 1 && last.tagName === "BR") { el.removeChild(last); }
      else if (last.nodeType === 1 && !norm(last.textContent) && !last.querySelector("img,table")) { el.removeChild(last); }
      else if (last.nodeType === 1) { trimTrailing(last); break; }
      else break;
      last = el.lastChild;
    }
  }

  /**
   * Finds a typed signature (the name, optionally followed by title, company,
   * phone, address) at the end of the message and deletes it.
   * Returns true when something was removed.
   */
  function removeTypedSignature(wrapper, closing, c) {
    var doc = wrapper.ownerDocument;
    var walker = doc.createTreeWalker(wrapper, 4 /* SHOW_TEXT */, null);
    var n, nameNode = null;
    while ((n = walker.nextNode())) {
      if (c.nameLine.test(norm(n.nodeValue))) nameNode = n; // keep last match
    }
    if (!nameNode) return false;

    // Must come after the closing line ("Sincerely,") when there is one.
    if (closing) {
      var pos = closing.compareDocumentPosition(nameNode);
      if (!(pos & 4 /* FOLLOWING */)) return false;
    }

    // Start the cut at the whole line that holds the name, not just the text node.
    var start = nameNode;
    var block = nearestBlock(nameNode, wrapper);
    var nameText = norm(nameNode.nodeValue);
    if (block !== wrapper && block !== closing && !block.contains(closing) &&
        norm(block.textContent).indexOf(nameText) === 0) {
      start = block;
    } else {
      while (start.parentNode && start.parentNode !== block &&
             norm(start.parentNode.textContent).indexOf(nameText) === 0) {
        start = start.parentNode;
      }
    }

    var range = doc.createRange();
    range.setStartBefore(start);
    range.setEnd(wrapper, wrapper.childNodes.length);
    var cut = norm(range.toString());
    if (cut.length > MAX_TYPED_SIG_CHARS) return false;
    // Without a closing line, only cut when it clearly looks like a signature.
    if (!closing && !c.hints.test(cut)) return false;
    // With a closing line, a bare first name or a signature block is fine;
    // anything else after the name must look like signature content.
    var rest = norm(cut.replace(c.nameLine, ""));
    if (rest && !c.hints.test(rest)) return false;

    range.deleteContents();
    trimTrailing(wrapper);
    return true;
  }

  /**
   * Returns { html, addedSignature, replacedTypedSignature, ndLogo, incLogo, alreadyFormatted }.
   * config is optional; without it the default signature is used.
   */
  function transform(html, doc, config) {
    var c = normalizeConfig(config);
    doc = doc || new DOMParser().parseFromString(html, "text/html");
    var body = doc.body;
    var boundary = findBoundary(body);
    // Only the new message counts: a quoted earlier email that was formatted
    // also carries the fs-mine marker, and must not block this one.
    if (alreadyFormattedAbove(body, boundary)) {
      return { html: html, addedSignature: false, alreadyFormatted: true };
    }

    var range = doc.createRange();
    range.setStart(body, 0);
    if (boundary) range.setEndBefore(boundary); else range.setEnd(body, body.childNodes.length);
    var mine = range.extractContents();

    var wrapper = doc.createElement("div");
    wrapper.className = "fs-mine";
    wrapper.setAttribute("style", "font-family:" + FONT + ";font-size:12pt;color:rgb(0,0,0)");
    wrapper.appendChild(mine);

    var addedSignature = false;
    var replacedTypedSignature = false;
    if (!hasRealSignature(wrapper, c)) {
      var closing = findClosing(wrapper);
      replacedTypedSignature = removeTypedSignature(wrapper, closing, c);
      stripTrailingBreaks(wrapper);
      var tmp = doc.createElement("div");
      tmp.innerHTML = signatureHtml(c);
      var sig = tmp.firstChild;
      if (closing && closing.parentNode) {
        closing.parentNode.insertBefore(sig, closing.nextSibling);
      } else {
        wrapper.appendChild(sig);
      }
      addedSignature = true;
    }

    // Space between the signature and the quoted thread.
    if (boundary) wrapper.appendChild(doc.createElement("br"));
    body.insertBefore(wrapper, body.firstChild);
    return {
      html: doc.documentElement.outerHTML,
      addedSignature: addedSignature,
      replacedTypedSignature: replacedTypedSignature,
      ndLogo: addedSignature && c.ndLogo,
      incLogo: addedSignature && c.incLogo,
      alreadyFormatted: false
    };
  }

  root.FormatAndSign = { transform: transform, ND_CID: ND_CID, INC_CID: INC_CID, DEFAULT_CONFIG: DEFAULT_CONFIG };
})(typeof window !== "undefined" ? window : this);
