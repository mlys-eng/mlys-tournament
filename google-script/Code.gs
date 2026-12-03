// ===== MLYS ELITE SERIES — GOOGLE APPS SCRIPT BACKEND =====
// [EN] Clean WhatsApp group URL starting with https:// so app.js shows the join button
// [ML] Join WhatsApp Group button varan https:// vechu thudangunna link maathram iduka
const WHATSAPP_GROUP = "https://chat.whatsapp.com/Lu3Y0mf62G09u4uvzFOdDq?s=sw&p=a&iam=2";

function doPost(e) {
  try {
    // [EN] Read form data from URLSearchParams (e.parameter) or JSON fallback
    // [ML] Website-il ninnu varunna form data edukkunnu
    let p = {};
    if (e && e.parameter && Object.keys(e.parameter).length > 0) {
      p = e.parameter;
    } else if (e && e.postData && e.postData.contents) {
      p = JSON.parse(e.postData.contents);
    }

    // [EN] Basic field validation
    // [ML] Ella field-ukalum fill cheythittundo ennu check cheyyunnu
    if (!p.name || !p.ign || !p.tag || !p.th || !p.phone) {
      return jsonResponse({
        ok: false,
        message: "Please fill all required fields."
      });
    }

    // [EN] Rate limiting: max 20 submissions per minute to prevent spam
    // [ML] Spam thadayan 1 minute-il 20 entry vare maathram anuvadhikkunnu
    const cache = CacheService.getScriptCache();
    const count = Number(cache.get("rate_count") || 0);
    if (count >= 20) {
      return jsonResponse({
        ok: false,
        message: "Too many requests. Please try again in 1 minute."
      });
    }
    cache.put("rate_count", String(count + 1), 60);

    // [EN] Open active Google Sheet and get or create 'Registrations' tab
    // [ML] Google Sheet-il 'Registrations' tab edukkunnu (illenkil puthiyathu create cheyyum)
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName("Registrations");
    if (!sheet) {
      sheet = ss.insertSheet("Registrations");
      sheet.appendRow([
        "Timestamp",
        "Full Name",
        "In-Game Name",
        "Player Tag",
        "Town Hall",
        "WhatsApp Number",
        "Consent"
      ]);
      sheet.getRange(1, 1, 1, 7).setFontWeight("bold");
    }

    // [EN] Normalize Player Tag (uppercase, ensure leading #)
    // [ML] Player Tag uppercase aakki munpil # undennu urappakkunnu
    const cleanTag = "#" + String(p.tag).trim().toUpperCase().replace(/^#/, "");

    // [EN] Duplicate check against existing Player Tags in column D
    // [ML] Ee Player Tag munpu register cheythittundo ennu check cheyyunnu
    const lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      const existingTags = sheet.getRange(2, 4, lastRow - 1, 1).getValues().flat();
      if (existingTags.includes(cleanTag)) {
        return jsonResponse({
          ok: false,
          message: "This Player Tag is already registered!"
        });
      }
    }

    // [EN] Append new registration row to Google Sheet
    // [ML] Player details Google Sheet-il save cheyyunnu
    sheet.appendRow([
      new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      String(p.name).trim(),
      String(p.ign).trim(),
      cleanTag,
      String(p.th).trim(),
      String(p.phone).trim(),
      p.consent ? "Yes" : "No"
    ]);

    // [EN] Return success message and WhatsApp group link
    // [ML] Registration success message-um WhatsApp group link-um thirichu ayakkunnu
    return jsonResponse({
      ok: true,
      message: "Registration successful! Join the WhatsApp group below.",
      group: WHATSAPP_GROUP
    });

  } catch (err) {
    return jsonResponse({
      ok: false,
      message: "Server error: " + err.message
    });
  }
}

// [EN] Helper to return JSON response
// [ML] JSON format-il output ayakkanulla helper function
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}