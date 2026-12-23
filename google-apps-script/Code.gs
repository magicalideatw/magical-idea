/**
 * 魔幻點子詢價表單 — Google Apps Script
 *
 * 設定步驟：
 * 1. 建立 Google 試算表，第一列填入標題（見 setupSheet 函式）
 * 2. 試算表 → 擴充功能 → Apps Script，貼上此程式碼
 * 3. 修改下方 RECIPIENT_EMAIL 為你的 Gmail
 * 4. 修改 SECRET 為自訂密鑰（與 .env.local 的 GOOGLE_SCRIPT_SECRET 相同）
 * 5. 執行 setupSheet 一次（授權 Gmail + 試算表）
 * 6. 部署 → 新增部署 → 網頁應用程式
 *    - 執行身分：我
 *    - 具有存取權的使用者：任何人
 * 7. 複製部署 URL 到 .env.local 的 GOOGLE_SCRIPT_URL
 *
 * 既有試算表會保留「預算範圍」等舊欄位；新欄位會接在右側，不會刪除歷史資料。
 */

var RECIPIENT_EMAIL = "your@gmail.com";
var SECRET = "change-this-secret-key";
var SHEET_NAME = "詢價表單";

var SHEET_HEADERS = [
  "提交時間",
  "姓名",
  "電話",
  "Email",
  "活動日期",
  "活動地點",
  "活動類型",
  "服務需求",
  "預算範圍",
  "備註",
  "活動開始時間",
  "活動結束時間",
  "活動縣市",
  "詳細活動地點",
  "預計活動人數",
  "魔術方案",
  "預計魔術演出時間",
  "燈光／音響活動使用時間",
  "服務方案",
  "服務費用小計",
  "車馬費",
  "預估總金額",
];

function setupSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  ensureSheetHeaders(sheet);
}

function ensureSheetHeaders(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(SHEET_HEADERS);
    sheet.getRange(1, 1, 1, SHEET_HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
    return;
  }

  var lastColumn = Math.max(sheet.getLastColumn(), 1);
  var existing = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];

  for (var i = 0; i < SHEET_HEADERS.length; i++) {
    if (!existing[i]) {
      sheet.getRange(1, i + 1).setValue(SHEET_HEADERS[i]).setFontWeight("bold");
    }
  }

  sheet.setFrozenRows(1);
}

function quoteLineSummary(data) {
  if (data.quote && data.quote.lineItems) {
    return data.quote.lineItems
      .map(function (item) {
        return item.label + " " + item.display;
      })
      .join("；");
  }

  return data.servicesLabel || "";
}

function quoteSubtotal(data) {
  if (data.quote && typeof data.quote.serviceSubtotal === "number") {
    return "NT$" + data.quote.serviceSubtotal;
  }

  return "";
}

function quoteTravel(data) {
  return (data.quote && data.quote.travelLabel) || "";
}

function quoteTotal(data) {
  if (data.quote && data.quote.estimatedTotal != null) {
    return "NT$" + data.quote.estimatedTotal;
  }

  if (data.quote && data.quote.travelQuoteOnly) {
    return "另行報價";
  }

  return "";
}

function locationSummary(data) {
  var parts = [];
  if (data.eventCityLabel) parts.push(data.eventCityLabel);
  if (data.eventLocation) parts.push(data.eventLocation);
  return parts.join(" ") || data.eventLocation || "";
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    if (data.secret !== SECRET) {
      return jsonResponse({ success: false, error: "Unauthorized" }, 401);
    }

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) {
      setupSheet();
      sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    }

    ensureSheetHeaders(sheet);

    var timestamp = Utilities.formatDate(
      new Date(),
      "Asia/Taipei",
      "yyyy-MM-dd HH:mm:ss",
    );

    sheet.appendRow([
      timestamp,
      data.name || "",
      data.phone || "",
      data.email || "",
      data.eventDate || "",
      locationSummary(data),
      data.eventTypeLabel || data.eventType || "",
      data.servicesLabel || (data.services || []).join("、") || "",
      "",
      data.notes || "",
      data.eventStartTimeLabel || data.eventStartTime || "",
      data.eventEndTimeLabel || data.eventEndTime || "",
      data.eventCityLabel || data.eventCity || "",
      data.eventLocation || "",
      data.expectedGuests || "",
      data.magicPlanLabel || "",
      data.magicPerformanceTimeLabel || data.magicPerformanceTime || "",
      data.lightingSoundDurationLabel || "",
      quoteLineSummary(data),
      quoteSubtotal(data),
      quoteTravel(data),
      quoteTotal(data),
    ]);

    var subject =
      "【魔幻點子】新詢價 — " + (data.name || "未提供姓名");

    var body =
      "您收到一則新的詢價表單：\n\n" +
      "━━━━━━━━━━━━━━━━━━━━\n" +
      "姓名： " +
      (data.name || "") +
      "\n" +
      "電話： " +
      (data.phone || "") +
      "\n" +
      "Email： " +
      (data.email || "") +
      "\n" +
      "活動日期： " +
      (data.eventDate || "") +
      "\n" +
      "活動開始時間： " +
      (data.eventStartTimeLabel || data.eventStartTime || "") +
      "\n" +
      "活動結束時間： " +
      (data.eventEndTimeLabel || data.eventEndTime || "（未填）") +
      "\n" +
      "活動縣市： " +
      (data.eventCityLabel || data.eventCity || "") +
      "\n" +
      "詳細活動地點： " +
      (data.eventLocation || "") +
      "\n" +
      "活動類型： " +
      (data.eventTypeLabel || data.eventType || "") +
      "\n" +
      "預計活動人數： " +
      (data.expectedGuests || "（未填）") +
      "\n" +
      "魔術方案： " +
      (data.magicPlanLabel || "（未填）") +
      "\n" +
      "預計魔術演出時間： " +
      (data.magicPerformanceTimeLabel || data.magicPerformanceTime || "（未填）") +
      "\n" +
      "服務需求： " +
      (data.servicesLabel || (data.services || []).join("、") || "") +
      "\n" +
      "燈光／音響活動使用時間： " +
      (data.lightingSoundDurationLabel || "（未填）") +
      "\n" +
      "服務方案： " +
      (quoteLineSummary(data) || "") +
      "\n" +
      "服務費用小計： " +
      quoteSubtotal(data) +
      "\n" +
      "車馬費： " +
      quoteTravel(data) +
      "\n" +
      "預估總金額： " +
      quoteTotal(data) +
      "\n" +
      "備註： " +
      (data.notes || "（無）") +
      "\n" +
      "━━━━━━━━━━━━━━━━━━━━\n" +
      "提交時間： " +
      timestamp;

    MailApp.sendEmail({
      to: RECIPIENT_EMAIL,
      subject: subject,
      body: body,
      replyTo: data.email || "",
    });

    return jsonResponse({ success: true });
  } catch (error) {
    return jsonResponse(
      { success: false, error: error.message || "Internal error" },
      500,
    );
  }
}

function jsonResponse(obj, statusCode) {
  var output = ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );

  if (statusCode) {
    // Apps Script 不支援 HTTP status，錯誤訊息放在 body 中
  }

  return output;
}
