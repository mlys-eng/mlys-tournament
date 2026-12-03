// MLYS registration back end (Google Apps Script) // MLYS രജിസ്ട്രേഷൻ ബാക്ക്-എൻഡ്
// Ithu GitHub-il upload cheyyaruth. Google Sheet-nte Apps Script-il maathram paste cheyyuka. // GitHub-ൽ ഇടരുത്; Google Sheet-ന്റെ Apps Script-ൽ മാത്രം ഇടുക

const WHATSAPP_GROUP = "https://chat.whatsapp.com/Lu3Y0mf62G09u4uvzFOdDq?s=sw&p=a&iam=2"; // WhatsApp group link // വാട്സാപ്പ് ഗ്രൂപ്പ് ലിങ്ക്
const OPEN = true;           // false = registration close // false ആക്കിയാൽ രജിസ്ട്രേഷൻ അടയും
const MAX_ENTRIES = 300;     // ithil kooduthal edukkilla // പരമാവധി എൻട്രികൾ
const MAX_PER_MINUTE = 20;   // spam control // മിനിറ്റിൽ പരമാവധി റിക്വസ്റ്റുകൾ

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000); // Parallel entries clash cheyyathirikkan lock // ഒരേസമയം വരുന്ന എൻട്രികൾക്ക് ലോക്ക്
    return handle((e && e.parameter) || {});
  } catch (err) {
    console.error(err);
    return reply(false, "Server busy. Please try again.");
  } finally {
    lock.releaseLock();
  }
}

function handle(p) {
  if (!OPEN) return reply(false, "Registration is closed.");
  if (p.website) return reply(false, "Rejected."); // Honeypot bot check // ബോട്ട് ട്രാപ്പ് ചെക്ക്

  const cache = CacheService.getScriptCache();
  const key = "m" + Math.floor(Date.now() / 60000);
  const hits = Number(cache.get(key) || 0);
  if (hits >= MAX_PER_MINUTE) return reply(false, "Too many requests. Try again in a minute.");
  cache.put(key, String(hits + 1), 120);

  const name = String(p.name || "").trim();
  const ign = String(p.ign || "").trim();
  const tag = String(p.tag || "").trim().toUpperCase();
  const th = Number(p.th);
  const phone = String(p.phone || "").trim().replace(/^(?=[6-9]\d{9}$)/, "+91"); // India 10-digit number-inu +91 // ഇന്ത്യൻ 10 അക്ക നമ്പറിന് +91

  if (!name || name.length > 40 || !ign || ign.length > 30 ||
      !/^#[0289PYLQGRJCUV]{4,12}$/.test(tag) ||
      !(th >= 10 && th <= 19 && Math.floor(th) === th) ||
      !/^\+\d{8,14}$/.test(phone) || p.consent !== "yes") {
    return reply(false, "Please check your details.");
  }

  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName("Registrations");
  if (!sheet) {
    sheet = book.insertSheet("Registrations");
    sheet.appendRow(["Time", "Name", "In-game name", "Player tag", "TH", "WhatsApp"]); // Column headers // കോളങ്ങൾ
    sheet.setFrozenRows(1);
  }

  const rows = sheet.getDataRange().getValues().slice(1);
  if (rows.length >= MAX_ENTRIES) return reply(false, "Registration is full.");
  const digits = v => String(v).replace(/\D/g, "");
  if (rows.some(r => String(r[3]) === tag || digits(r[5]) === digits(phone))) {
    return reply(false, "This player tag or number is already registered."); // Duplicate entry block // ഡ്യൂപ്ലിക്കേറ്റ് തടയുന്നു
  }

  // "'" = formula aayi run aakathirikkan // സ്പ്രെഡ്‌ഷീറ്റിൽ ഫോർമുലയായി റൺ ആകാതിരിക്കാൻ
  const text = v => "'" + v;
  sheet.appendRow([new Date(), text(name), text(ign), text(tag), th, text(phone)]);
  return reply(true, "Registered! Watch the live stream at 7:30 PM.", WHATSAPP_GROUP);
}

function reply(ok, message, group) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok, message: message, group: group || "" }))
    .setMimeType(ContentService.MimeType.JSON);
}