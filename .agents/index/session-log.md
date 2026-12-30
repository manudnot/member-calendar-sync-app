# Development Session Log & Architecture History

## 📅 Session Log: 2026-12-30 (Update 3)

### Version 4.30 - OCR HTML Table Cleanup & Anti-Hallucination Member Guard
- **Clean `<table>` Parsing (`normalizeThaiDocumentText`)**:
  - Converts HTML table tags (`<tr>`, `<td>`, `<br/>`) returned by `typhoon-ocr` into clean pipe-separated lines before sending to LLM.
- **Anti-Hallucination Guard & Prompt Hardening (`analyzeMissionOrderWithAI`)**:
  - Added explicit prompt constraints forbidding `qwen2.5:7b` from copying example locations (`ห้องประชุม กจสท.สส.`) or picking database members not present in the input text.
  - Added post-processing verification ensuring any AI-matched member name actually appears in the normalized input text (unless `@All`/`ทุกคน` or Royal Mission `เวรหมาย`).
  - Expanded `LOCAL_AI Chat` timeout cap from 28s to `Math.min(40000, remainingMs)`.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-12-30 (Update 2)

### Version 4.29 - Auto-Include New Supabase Members in Web Calendar Filter (`visibleMemberIds`)
- **Fixed Hidden Events for Newly Added Members (`src/App.jsx`)**:
  - Updated the Supabase members `useEffect` to automatically append newly fetched member IDs (e.g. `mem_wit`, `mem_chart`, `mem_sao`, `mem_1798433346028`) into `visibleMemberIds` so their assigned events appear immediately on load without requiring manual "Select All".
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-12-30

### Version 4.28 - Dual-AI Hybrid Support (OpenTyphoon Primary + Ubuntu/Tailscale Local AI Fallback)
- **Configurable Local AI Fallback (`api/line-webhook.js`)**:
  - Added `LOCAL_AI_BASE_URL`, `LOCAL_AI_API_KEY`, `LOCAL_AI_OCR_MODEL` (default `typhoon-ocr`), and `LOCAL_AI_CHAT_MODEL` (default `qwen2.5:7b`) environment variables.
  - **Dual-OCR (`extractTextWithTyphoonOCR`)**: Uses OpenTyphoon OCR as primary (20s timeout when fallback is configured) and automatically falls back to `LOCAL_AI_OCR_MODEL` via `${LOCAL_AI_BASE_URL}/chat/completions` if OpenTyphoon OCR times out or errors.
  - **Dual-LLM (`analyzeMissionOrderWithAI`)**: Uses `typhoon-v2.5-30b-a3b-instruct` as primary (28s cap when fallback is configured) and automatically falls back to `LOCAL_AI_CHAT_MODEL` within the remaining 52s Vercel budget.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-12-29 (Update 2)

### Version 4.27 - Dynamic Member Name Display, Busy-Member Filtering (LINE) & Conflict Alert + Default Non-Virtual (Web)
- **Fixed Raw `mem_xxx` Display in LINE Draft Summaries (`api/line-webhook.js`)**:
  - Updated `formatDraftSummaryMessage` and `formatDraftSummaryMessages` to accept and pass `dbMembers` to `formatMemberNamesForDisplay`, ensuring newly added members (e.g. `บีม` / `mem_1798433346028`) always display their real nickname instead of raw IDs.
- **LINE Bot Busy-Member Auto-Removal (`filterBusyMembersForMissions`)**:
  - Queries overlapping non-draft Supabase events for each draft mission's date range (`start_date..end_date`) and automatically removes any member who already has an event on that date.
- **Web App Conflict Alert & Default Non-Virtual Assignment (`src/App.jsx`, `src/components/Scheduler/MissionModal.jsx`)**:
  - Passed `events` into `MissionModal`. Ticking a member who already has an overlapping event on the selected date(s) triggers a `window.alert` warning with the conflicting event title(s) while still allowing selection.
  - When saving a mission on Web with no members selected (`selectedMembers.length === 0`), defaults to all active non-virtual members who are free on the selected date(s).
- **Supabase Virtual Members Added**:
  - Added `ร.ต. สุชาติ หงษ์ศิริ (ชาติ)`, `ร.ท. วิทยา ศรีถาวร (วิท)`, and `ร.ต. วีระชัย สุภากุล (เซา)` as active virtual members.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-12-29

### Version 4.26 - End-to-End 52s Time Budget for Image/File Pipeline & Multi-Day Official Memo Preservation
- **End-to-End Time Budget (`api/line-webhook.js`)**:
  - Added `budgetMs` parameter to `analyzeMissionOrderWithAI` and passed `remainingBudgetMs = Math.max(12000, 52000 - elapsed)` from `msgType === 'image'` and `msgType === 'file'` handlers.
  - Prevents combined OCR + AI latency from exceeding Vercel's 60s `maxDuration` and hanging silently without replying to LINE (verified at 52.02s total when Typhoon Chat timed out).
- **Streamlined Token Scaling**:
  - Tuned `targetMaxTokens` to `1800` for medium multi-mission texts (and `3500` for huge monthly schedules) with concise `notes` guidance.
- **Preserved Multi-Day Schedules in Official Memos (`บันทึกข้อความ`)**:
  - Restricted `isOfficialMemo` Section 1 date override to single-mission/missing-date cases only, and restricted `isMemoDoc` deduplication to same-day tasks (`uniqueMemoDates.size <= 1`), preserving separate rehearsal/event dates across official memos.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-12-14

### Version 4.25 - Prevent Silent Image Timeout & Improve Typhoon OCR Resilience
- **Removed Invalid `imageBase64` Fallback (`api/line-webhook.js`)**:
  - Removed the fallback call to `analyzeMissionOrderWithAI(null, imageBase64)` which previously sent images to text-only `typhoon-v2.5-30b-a3b-instruct` (returning HTTP 400 and pushing total execution past Vercel's 60s `maxDuration` when OCR timed out).
- **Extended Typhoon OCR Timeout & Correct MIME Type**:
  - Extended `extractTextWithTyphoonOCR` timeout from 25s to **38s** and used `image/jpeg` (`image.jpg`) for LINE image downloads.
  - Ensures the bot always delivers a clear push notification back to LINE within Vercel's 60s limit even if Typhoon OCR experiences transient server overload.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-12-08

### Version 4.24 - Dynamic Non-Virtual Member Default Assignment
- **Shared Helper `getDefaultNonVirtualMemberIds(dbMembers)` (`api/line-webhook.js`)**:
  - Dynamically queries active, non-archived, non-virtual members (`member_type !== 'virtual'`, `id !== 'mem_wm'`) from Supabase `members` whenever a LINE mission order does not specify assignees (or uses `@All` / `ทุกคน`).
  - Preserves specific member matching when names are detected in the order, and preserves `เวรหมาย` (`mem_wm`) for Royal Missions (`904/HMSV`).
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.23 - Default Core Member Assignment (นอต, เติร์ธ, จูน)
- **Default Assignee Rule (`api/line-webhook.js`)**:
  - Defined `DEFAULT_CORE_MEMBER_IDS = ['mem_manudnot', 'mem_third', 'mem_june']` (`นอต, เติร์ธ, จูน`).
  - When a LINE mission order does not mention specific staff members (and is not a Royal Mission `904/HMSV`, which defaults to `เวรหมาย`), the bot automatically assigns `นอต, เติร์ธ, จูน` instead of `ไม่ระบุ`.
  - Added `@all` matching to `matchMemberIds` and preserved specific member matching whenever names are detected in the order.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-12-06

### Version 4.22 - 14-Day Thai Weekday Calendar Context, Negated "วันนี้" Fix & Real 3-Minute Auto-Save Engine
- **14-Day Thai Weekday Calendar Context (`analyzeMissionOrderWithAI`)**:
  - Injected today's Thai weekday name and a 14-day Thai weekday lookup table (`2026-12-06 (วันอาทิตย์)` ... `2026-12-19 (วันเสาร์)`) into `systemPrompt`, plus explicit rule ignoring negated dates (`วันนี้ไม่มี`, `งดวันนี้`) in favor of rescheduled weekdays (`วันอังคารหน้า` -> `2026-12-08`).
- **Fixed Negated `"วันนี้"` Override in `parseThaiMissionDates`**:
  - Prevented `"วันนี้ไม่มี ... วันอังคารหน้า"` from falsely triggering `s.includes('วันนี้')` and overwriting AI's `2026-12-08` with `todayIso`.
- **Real 3-Minute Auto-Save & LINE Push Notification**:
  - Extracted shared `saveMissionsToSupabase` helper and added `processAutoSaveExpiredDrafts` + `GET /api/line-webhook?action=auto-save-drafts` endpoint.
  - Drafts aged >= 3 minutes are automatically inserted into Supabase `events`, cleared, and pushed back to LINE (`⏰ ครบ 3 นาที — พิราบบันทึกภารกิจให้อัตโนมัติเรียบร้อยครับ...`).
  - Extended `DRAFT_TTL_MS` to 2 hours and added `autoSaveExpiredDraftsTrigger()` + `setupAutoSaveDraftsTrigger()` in `gas/Code.gs` for 1-minute scheduled execution.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-12-03

### Version 4.21 - Strict Command Matching (<=20 Chars), Buddhist Era Year Normalization (2570 -> 2027) & Numbered Mission Chunking
- **Prevented False-Positive Confirm/Cancel/Edit Hijacking**:
  - Restricted Confirm (`ยืนยัน`/`บันทึก`) and Cancel (`ยกเลิก`) command detection strictly to short messages (`<= 20` chars), preventing body text like `"ควรตรวจสอบยืนยัน"` or `"บันทึกข้อความ"` from bypassing AI extraction.
  - Updated `isNewMissionOrder` to recognize structured mission fields (`ภารกิจ:`, `สถานที่:`, `รายละเอียด:`, `กำหนดการ`) and restricted `isExplicitEditCmd` to `<= 3` lines so `"แก้"`/`"แก้ไข"` inside mission bodies never triggers draft-edit mode.
- **Generalized Thai Buddhist Era Year Normalization**:
  - Updated `normalizeThaiDocumentText` to convert 2-digit Buddhist Era years (`60`–`89`, e.g. `ม.ค. 70` -> `ม.ค. 2570`) and added `normalizeIsoYear` in `analyzeMissionOrderWithAI` to convert any AI-returned BE ISO dates (`>= 2400`, e.g. `2570-01-03`) to CE (`2027-01-03`).
- **Parallel Chunking for Numbered Mission Lists**:
  - Extended parallel chunking to support `1. ภารกิจ:` ... `9. ภารกิจ:` lists (`>= 5` items), extracting all 9 missions in ~26.8s.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-11-27

### Version 4.20 - Parallel Date-Block Chunking, 4000-Token Budget & Multi-Bubble LINE Delivery
- **Parallel Date-Block Chunking (`analyzeMissionOrderWithAI`)**:
  - Automatically splits long multi-date schedules (≥ 5 `วันที่ ...` blocks) into chunks of 3 date blocks while preserving top header context (month/year), and processes all chunks concurrently via `Promise.all`.
  - Reduced 17-mission Royal schedule processing time from >50s timeout down to **~15.3 seconds** with 100% full details retained.
- **Dynamic Token & Timeout Scaling + Safe JSON Recovery**:
  - Scaled `max_completion_tokens` up to `4000` and primary timeout up to `50s` (within Vercel's 60s `maxDuration` budget) for long/multi-mission inputs, and `1000` tokens / `35s` for short single-mission inputs.
  - Added `parseMissionsJsonSafely` to recover complete `{ ... }` mission objects if an array is ever truncated near the end.
- **Multi-Bubble LINE Delivery (`formatDraftSummaryMessages`)**:
  - Splits draft summaries exceeding 4,500 characters cleanly along item boundaries into up to 5 LINE message bubbles (preserving 100% of details without truncation) with `quickReply` attached to the last bubble.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-11-10

### Version 4.19 - Typhoon AI Latency Optimization & Multi-Attempt Auto-Retry
- **Streamlined Token Limits for Faster Generation**:
  - Reduced `max_completion_tokens` from 1500 to 700 tokens in primary attempt and 500 tokens in retry attempt, accelerating LLM generation time by >50%.
- **Multi-Attempt Auto-Retry System**:
  - Implemented 2-stage execution in `analyzeMissionOrderWithAI`:
    - Attempt 1: 30s timeout with 700 tokens.
    - Attempt 2 (Auto-Retry): 18s quick retry with 500 tokens upon timeout or failure.
  - Guarantees execution completes safely within Vercel's 60s serverless lifespan while providing resilience against intermittent OpenTyphoon server latency spikes.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.18 - Full Nokyoong (ExpenseTracker) Architecture for Text Mission Orders
- **Instant Acknowledgment & LINE Loading Animation (< 1s)**:
  - Text mission orders now immediately respond with `replyToken`:
    `⏳ พิราบได้รับข้อความคำสั่งแล้วครับ\nกำลังอ่านและวิเคราะห์ภารกิจด้วย Typhoon AI โปรดรอสักครู่...`
  - Simultaneously activates LINE typing loading animation (`startLineLoadingAnimation(userId, 60)`).
- **Eliminated Webhook Timeout Risk**:
  - Immediately closes LINE Webhook HTTP 200 loop in < 1 second, granting Typhoon AI up to 50 seconds in the background.
- **Asynchronous Push Delivery of Draft Summary**:
  - Automatically delivers the final draft summary and interactive action buttons (`[✅ ยืนยันบันทึก]`, `[❌ ยกเลิก]`) via `pushLineMessage` once AI finishes.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.17 - 100% Pure Typhoon AI Pipeline (Removed Regex Fallback & Streamlined Prompt)
- **Eliminated Corrupted Fallback Regex Parser (`parseAllThaiMissions`)**:
  - Removed regex fallback parsing completely from `analyzeMissionOrderWithAI` so the bot never generates distorted titles like `"พรุ่งนี้ วันพุธที่"`, misclassified categories, or `"ตลอดวัน"` for military times.
  - In case Typhoon AI fails or returns invalid output, the system cleanly informs the user with an honest retry message instead of creating corrupted drafts.
- **Optimized Typhoon AI System Prompt & Generation Speed**:
  - Streamlined the prompt instructions and reduced `max_completion_tokens` from 3072 to 1500, reducing round-trip latency from ~20s down to ~4-8s.
  - Guaranteed accurate extraction of military times (`1000 น.` -> `10:00`), meeting titles (`ประชุมเตรียมการก่อนการซักซ้อมย่อยครั้งที่ 2`), and categories (`🟢 ประชุม`).
- **Free LINE Loading Animation on Text Orders**:
  - Triggers `startLineLoadingAnimation` on incoming text orders without extra push messages, keeping LINE quota 100% free (0 push messages used) and replying cleanly with `replyToken`.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.16 - Natural Draft Editing & Prevention of False-Positive Edit Errors on Meeting Orders
- **Prevented False-Positive Edit Errors on Mission Announcements (`api/line-webhook.js`)**:
  - Eliminated global `.includes('แก้ไข')` scanning which previously caused announcements with phrases like "ผลการปรับปรุงแก้ไขปัญหา..." to be rejected with `"❌ ไม่พบร่างภารกิจที่ค้างอยู่ในการแก้ไขครับ"`.
  - Added `isNewMissionOrder` heuristic (detecting Thai date patterns + multi-line meeting/mission contexts) so official announcements always proceed to AI mission extraction.
- **Enabled Natural Language Draft Editing Without Typing "แก้ไข"**:
  - When an active draft is present, incoming messages starting with field labels (`ผู้รับผิดชอบ ...`, `ชื่อ ...`, `สถานที่ ...`, `เวลา ...`, `ชุด ...`), member nicknames directly (e.g. `พี่เติร์ธ`, `เติร์ธ`), or quick changes (`ชุดฝึก`, `ภารกิจหมาย`) are immediately applied to the draft.
  - Normalized time input in draft updates (e.g. `เวลา 1000 น.` -> `10:00`).
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-10-31

### Version 4.15 - Fix Royal Mission (ภารกิจหมาย 904/HMSV) Parsing, Time Extraction & Location Leak Prevention
- **Eliminated "วันที่" as Title in Fallback Engine (`parseAllThaiMissions` in `api/line-webhook.js`)**:
  - Automatically strips `"วันที่"` / `"วัน"` prefix and discards generic date terms from `inlineTitle`.
  - For Royal Missions (with `904`, `HMSV`, or `เสด็จ`), titles are synthesized cleanly as `หมาย 904, HMSV`, `หมาย 904`, or `หมาย HMSV`.
- **Accurate Thai Time Extraction for Sublines**:
  - Added regex `(?:เวลา\s*)?([01]?\d|2[0-3])[\.:]([0-5]\d)(?:\s*น\.?)?` to capture subline times like `เวลา 16.00 น.`, `เวลา 19.00 น.`, `15.00 น.`, and converts them into ISO time strings (`16:00`, `19:00`, `15:00`) with `all_day: false`.
- **Fixed Location Leak Across Items**:
  - Reset `pendingDateMissions = []` upon encountering each new date, preventing the last item's location (e.g. วัดพระศรีรัตนศาสดาราม) from bleeding backwards into preceding dates.
  - Excluded subline time headers and memorial/academic reference dates (e.g. `เฉลิมพระชนมพรรษา 6 รอบ 28 กรกฎาคม 2567`, `ปีการศึกษา 2566 – 2567`) from falsely triggering new date events.
- **Enforced Royal Assignment to "เวรหมาย" (`mem_wm`)**:
  - Automatically assigns `mem_wm` ("เวรหมาย") for all Royal Missions, preventing external rank references (e.g. `นาวาอากาศเอก`) from falsely matching staff members (e.g. "เอก").
- **Extended Typhoon AI Chat Completion Timeout**:
  - Increased AI timeout from 20s to 35s (`AbortSignal.timeout(35000)`) and optimized the system prompt with multi-item Royal Mission parsing rules.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.14 - Instant Acknowledgment, LINE Loading Animation & Async Push Delivery (Expense Bot Style)
- **Instant Acknowledgment (< 1s)**:
  - Responds immediately to user upon receiving any PDF or image with `replyToken`:
    `⏳ พิราบได้รับไฟล์ "${fileName}" แล้วครับ กำลังอ่านข้อความและวิเคราะห์ภารกิจด้วย Typhoon AI โปรดรอสักครู่...`
  - Prevents the chat from going silent ("เงียบหายไปเลย") and eliminates user anxiety while waiting for OCR/AI.
- **LINE Chat Loading Animation (`startLineLoadingAnimation`)**:
  - Triggers LINE's native typing/loading bubble (`POST /v2/bot/chat/loading/start`) to show active processing in chat.
- **Asynchronous Push Delivery (`deliverLineMessage`)**:
  - Automatically routes subsequent draft summaries and quick reply buttons (`✅ ยืนยันบันทึก`, `❌ ยกเลิก`) through `pushLineMessage` when `replyToken` has already been utilized for the instant acknowledgment.
  - Guarantees error messages and failure alerts are delivered to the user rather than failing silently.
- **Timeout Tuning & Multimodal Vision Fallback**:
  - Tightened Typhoon OCR timeout to 25s (`AbortSignal.timeout(25000)`), leaving ample execution margin within Vercel's 60s serverless container.
  - Added multimodal vision AI fallback on extracted scan images if OCR text is empty or times out.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.13 - Scanned PDF Embedded Image Extraction & Typhoon OCR Fast Path
- **Embedded Scan Extraction (`extractImagesFromPdfBuffer` in `api/line-webhook.js`)**:
  - Implemented high-performance binary stream extraction for JPEG scan images (`0xFF 0xD8 0xFF` ... `0xFF 0xD9`) embedded inside PDF files.
  - Automatically identifies scanned military mission orders (such as `0305-1958.pdf`).
  - Sends extracted JPEG images directly to Typhoon OCR as `image/jpeg` which completes in **~11 seconds** (compared to >50s or timeouts when submitting the raw PDF container).
- **Extended OCR Timeout**:
  - Increased `extractTextWithTyphoonOCR` timeout from 25s to 50s (`AbortSignal.timeout(50000)`) to safely accommodate multi-page documents under Vercel's 60s Serverless execution window.
- **Multi-Tier Text Extraction Fallback**:
  - Tier 1: Embedded scan JPEG extraction + Typhoon OCR (~11s).
  - Tier 2: Whole PDF Typhoon OCR (for non-standard embedded streams).
  - Tier 3: `pdf-parse` digital text extraction (for digital vector PDFs).
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

## 📅 Session Log: 2026-10-08

### Version 4.12 - Strict Category-Based Day Status & Clean Button Labels in HolidayModal
- **Direct Category Evaluation (`src/utils/helpers.js`)**:
  - Simplified `isWfhEvent(evt)` to strictly check `evt.category === 'WFH'` and `isHolidayEvent(evt)` to check `evt.category === 'วันหยุดพิเศษ' || evt.category === 'วันหยุดราชการ'`.
  - Removed title keyword guessing and sniffing: whatever option the user selects in the modal is respected 100% directly from `category`.
- **Button Labels & Payload Cleanup (`HolidayModal.jsx`)**:
  - Changed type selection button labels from `"วันหยุดพิเศษ (สีแดง)"` and `"วัน WFH (สีส้ม)"` to cleanly read **`"วันหยุดพิเศษ"`** and **`"วัน WFH"`**.
  - Updated submit button to `"บันทึกวันหยุดพิเศษ"` / `"บันทึกวัน WFH"`.
  - Removed automatic `[WFH]` prefixing in payload title: saves the exact title entered by user.
  - Custom entries list evaluates `entry.category === 'WFH'` directly.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.11 - Fix WFH Category Preservation & Prevent Bouncing to Red in HolidayModal
- **Root Cause Fix in `ensureEventCategoryAndColor` (`src/utils/helpers.js`)**:
  - Previously, periodic Supabase polling fetched events and mapped `category` to `'งานกองพัน'` because `WFH` was not in the legacy category array.
  - Added explicit preservation of `WFH` (`category_id: 'cat_wfh'`, `category: 'WFH'`, `color: '#f97316'`) and custom holidays (`category_id: 'cat_holiday'`, `color: '#ef4444'`).
  - Strengthened `isHolidayEvent` and `isWfhEvent` so that any event with WFH markers immediately returns `false` from `isHolidayEvent`, guaranteeing it never gets classified as a holiday.
- **HolidayModal Custom Entries Styling (`HolidayModal.jsx`)**:
  - Replaced ambiguous string check on line 330 with strict `isWfhEvent(entry) || String(entry.category).toUpperCase() === 'WFH'`.
  - Fixes the bug where WFH cards in the modal's "รายการที่บันทึกไว้ในระบบ" bounced from orange to red after 3 seconds.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.10 - Day Status Styling: Cell Background & Banners Only (No Event Bars/Cards, Clean WFH Text)
- **MonthGrid Day Status vs. Duty Missions (`MonthGrid.jsx`)**:
  - Filtered `dutyEvents` (`!isSpecialDayEvent(evt)`) for horizontal event bars overlay and `overflowCount`.
  - Custom holidays and WFH days are strictly treated as **Day Statuses** instead of duty missions: no event bars are rendered on the grid.
  - Implemented cell background priority: Red (`bg-rose-50 dark:bg-rose-950/20 border-rose-200/80`) if Holiday (official or custom); Orange (`bg-amber-50 dark:bg-amber-950/20 border-amber-200/80`) if WFH; if WFH overlaps with a normal/official holiday, Red background takes precedence.
- **Daily Modals & Agenda Cleanup (`DayEventsModal.jsx`, `DailyAgenda.jsx`)**:
  - Excluded special day events from daily event item lists (no duty mission cards created for holidays/WFH).
  - Kept top status notification banners: Red badge for Holidays, Orange badge for WFH.
  - Cleaned WFH banner text: Removed `🏠` emoji -> `ปฏิบัติงานที่พัก (WFH): [รายชื่อ/ภารกิจ]`.
- **Helpers (`src/utils/helpers.js`)**:
  - Added `isHolidayEvent`, `isWfhEvent`, and `isSpecialDayEvent` utilities.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.9 - Exclude Custom Holidays & WFH from iCal Feeds
- **iCal Feed Filtering (`api/feed.js`)**:
  - Excluded custom holidays (`วันหยุดพิเศษ`, `วันหยุดราชการ`) and WFH events (`WFH`, `ปฏิบัติงานที่พัก`) from `/api/feed.js`.
  - Ensures external calendar subscriptions (Apple Calendar, Google Calendar, Outlook) only receive actual team missions and duty rosters, without being cluttered by custom holidays or internal WFH schedules.
- **Google Apps Script Sync Update (`gas/Code.gs`)**:
  - Updated `syncSupabaseToGoogleCalendar()` to skip holidays and WFH days when syncing to Google Calendar.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.8 - 3-Tier Chronological Event Sorting (Spanned First, Timed Morning-to-Evening)
- **MonthGrid 3-Tier Sorting (`MonthGrid.jsx`)**:
  - Tier 1: Multi-day continuous spanned events (`span > 1`) placed at the topmost slots (`slot 0`, `slot 1`), sorted by longest span and start date.
  - Tier 2: All-day single-day events (`isAllDayEvent`).
  - Tier 3: Timed single-day events sorted strictly chronologically by `start_time` (morning -> afternoon -> evening), guaranteeing evening events appear at the bottom.
- **Daily Agenda & Modal Sync (`DailyAgenda.jsx`, `DayEventsModal.jsx`)**:
  - Sorted daily event lists with identical 3-tier rules to keep all views completely harmonious.
- **Git Commit**: Pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.7 - Custom Holidays (Red) & WFH (Orange) Management Modal
- **Quick Actions Button Reordering (`FirstTimeUserModal.jsx`)**:
  - Moved "จัดการสมาชิก" (Users icon) to the 1st button slot (replacing the previous add-mission button).
  - Placed new "วันหยุด & WFH" (CalendarOff icon) button in the 4th/last slot of the 2x2 grid.
  - Added shortcut button in `RightToolbar.jsx` for desktop access.
- **Dedicated Modal (`HolidayModal.jsx`)**:
  - Form to add Custom Holidays (Red) or Work From Home / WFH (Orange) with date ranges and member assignments.
  - Interactive list of custom items with deletion option.
  - Official Thai public holidays reference tab (Auto live sync).
- **Calendar & Agenda Visuals (`MonthGrid.jsx`, `DailyAgenda.jsx`, `DayEventsModal.jsx`)**:
  - Custom holidays turn calendar cells and day numbers Red with tooltips and banners.
  - WFH days render warm Orange styling (`bg-amber-50`, `text-amber-600`, tooltip & agenda banner).
- **Supabase Integration**:
  - Saved directly into existing `events` table (`category: 'วันหยุดพิเศษ'` / `'WFH'`) with zero SQL schema migration needed.

### Version 4.6 - Direct File Upload to Google Drive via GAS & LINE Bot Auto-Attachment
- **Direct File Upload UI (`MissionModal.jsx`)**:
  - Hidden file input ref supporting PDF, Word, Excel, PowerPoint, and images (JPEG, PNG, WebP, HEIC).
  - Clean dashed button with loading spinner (`Loader2`) during upload.
  - Mode toggle allowing users to switch between Direct Upload and pasting external links.
  - Preview card with link to Google Drive and trash delete button.
- **Vercel Serverless Upload Proxy (`api/upload.js`)**:
  - Proxies Base64 file uploads to Google Apps Script Web App endpoint (`GAS_DEPLOYMENT_URL`), preventing browser CORS issues.
- **GAS Drive Storage & Retention (`gas/Code.gs`)**:
  - `doPost(e)` receives fileBase64, decodes and saves into Google Drive directory: `MemberCalendarAttachments/YYYY-MM-DD/`.
  - Sets sharing permissions to anyone with link viewable.
  - Preserved 365-day automated cleanup trigger (`autoCleanupOldDriveFiles()`).
- **LINE Bot Concurrent Upload (`api/line-webhook.js`)**:
  - Concurrently uploads incoming images and PDF/documents to Google Drive during OCR/AI analysis.
  - Attaches the resulting Google Drive URL to draft missions and stores in Supabase `attachment_url`.
- **Git Commit**: `12aee54` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.5 - Modal UX Polish: Disabled Title AutoFocus & Optional Empty Members
- **Disabled Title AutoFocus**: Removed `autoFocus` from the event title input in `MissionModal.jsx` to prevent the on-screen keyboard from popping up and obstructing the modal on mobile/tablet devices.
- **Optional & Empty Default Members**:
  - Changed `selectedMembers` initial state on new mission creation from auto-selecting the first member (`members[0]`) to an empty array (`[]`).
  - Removed mandatory member requirement check in `handleSubmit`, allowing missions to be saved without assigned members.
  - Updated UI label from `Members *` to `Members`.
- **Git Commit**: `0ddf06b` pushed to `manudnot/member-calendar-sync-app` main branch. Deployed to Vercel.

### Version 4.4 - Supabase `attachment_url` Resilience & Auto-Fallback
- **Supabase Column Addition**: Verified SQL migration `ALTER TABLE public.events ADD COLUMN IF NOT EXISTS attachment_url TEXT;` executed on Supabase PostgreSQL.
- **Defensive Frontend Fallback**: Added `safeUpsertEvent` helper in `src/App.jsx` that automatically retries without `attachment_url` on any schema cache mismatch (`PGRST204`).
- **Conditional Payload**: Updated `buildSupaEventPayload` to omit `attachment_url` when no external attachment link is attached, preventing unnecessary schema checks.
- **Git Commit**: `c40b81d` pushed to `manudnot/member-calendar-sync-app` main branch. Deployed to Vercel.

## 📅 Session Log: 2026-10-07

### Version 4.3 - Direct-Typing 24h TimePicker, Auto-Adjust Time Validation, & Typhoon AI Title Fix
- **LINE Webhook Hardcoded Title Override Removal**: Removed lines 835–851 in `api/line-webhook.js` that hardcoded `m.title = 'นฝ. อบรมลมร้อน'` for any input containing "ความร้อน". Preserved pure Typhoon AI JSON extracted mission titles across multi-item requests.
- **Direct-Typing 24h TimePicker (`TimePicker24h`)**: Replaced `<select>` dropdown lists in `MissionModal.jsx` with an auto-tabbing direct numeric input:
  - Hours: 00-23. Auto-focuses to minutes when 2 digits are entered. Formats with `padStart(2, '0')` on blur or Tab.
  - Minutes: 00-59. Backspace on empty minute input jumps focus back to hour input.
- **Auto-Adjust & Start/End Time Validation**:
  - Automatically updates `endTime` in the modal UI (+1 hour) when `startTime` is changed and `startDate === endDate`.
  - Automatically syncs `endDate` if earlier than `startDate`.
  - Added real-time invalid time warning banner (`⚠️ เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่มต้น`) and prevents saving invalid event times in `handleSubmit`.
- **Git Commit**: `d77f670` pushed to `manudnot/member-calendar-sync-app` main branch. Deployed to Vercel.

## 📅 Session Log: 2026-09-07

### Version 3.4 - Enhanced Member Name & Color Customization UX
- **Preset Color Palette & Custom Picker**: Added 10 vibrant preset color swatches (Emerald, Teal, Blue, Indigo, Purple, Pink, Red, Amber, Lime, Slate) + native color picker with checkmark active indicator.
- **Live Avatar Preview**: Displays instant 2-letter Initials avatar preview in the edit form as the user types member name or changes color.
- **Sidebar Quick Edit**: Added quick edit button (`Edit3`) directly inside the Left Sidebar member list to allow instant editing without opening full management drawer.
- **Git Commit**: `1e57a2a` pushed to `manudnot/member-calendar-sync-app` main branch.
- **Verification**: `npm run build` succeeded in 2.18s (1642 modules transformed).

### Version 3.5 - Removed Sidebar Member Event Count Badge
- **Clean UI Cleanup**: Removed the event count badge (`<span>{count}</span>`) from the sidebar member selection items as requested.
- **Git Commit**: `43e7740` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 3.6 - Toggle Select All / Deselect All Members
- **Interactive Toggle**: Updated sidebar member filter button to toggle between "เลือกทั้งหมด" (Select All) and "ยกเลิกเลือกทั้งหมด" (Deselect All) dynamically.
- **Git Commit**: `6895225` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 3.7 - Strict Layout & Duty-Roster Spec Alignment
- **Removed Sidebar Edit Button**: Removed edit button from Left Sidebar as editing members is strictly managed via the Right Toolbar Member Management drawer (`👥`).
- **Removed Modal Visibility Switch**: Removed duplicate toggle switches from `MemberManagementModal.jsx` so opening/closing member event visibility is handled exclusively via the Left Sidebar checkboxes.
- **Git Commit**: `2810255` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 3.8 - F5 Page Refresh Persistence Fix (LocalStorage + Supabase Upsert)
- **Instant LocalStorage Persistence**: Initialized state and saved member/event CRUD mutations directly to `localStorage` (`member_calendar_members` and `member_calendar_events`) so edited names & colors survive F5 refreshes instantly.
- **Supabase Upsert Sync**: Replaced `.update()` with `.upsert()` for both members and events to guarantee database rows are created or updated automatically on cloud sync.
- **Git Commit**: `8b6d791` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 3.9 - Permanent Fix for F5 Overwrite (Client-First LocalStorage Sync)
- **Root Cause Fix**: Identified that initial `useEffect` fetch from Supabase was unconditionally overwriting `localStorage` with old database rows on page reload (F5).
- **Client-First Sync**: Updated `fetchData()` on mount to check if `localStorage` contains user edits. If so, it preserves local edits (`Champ`, custom colors) and pushes them to Supabase via `.upsert(localMembers)`, preventing any reset upon F5.
- **Git Commit**: `1c53164` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.0 - Soft Delete / Member Resignation Mode
- **Soft Delete Action**: Added `UserX` (แจ้งลาออก - Soft Delete) button in `MemberManagementModal.jsx` to archive members without wiping historic task records (`is_archived: true`).
- **Daily Agenda Historical Display**: Rendered soft-deleted members on historical tasks in `DailyAgenda.jsx` with an explicit `(ลาออก)` badge.
- **Future Selection Filtering**: Filtered out soft-deleted members from `Sidebar.jsx` and `MissionModal.jsx` so resigned members cannot be assigned to future events.
- **Restore Capability**: Added `UserCheck` (คืนสภาพสมาชิก) action in `MemberManagementModal.jsx` to easily un-archive members.
- **Git Commit**: `e7ef4f0` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.1 - Sorted Member List (Active Top, Resigned Bottom)
- **Member Order Sorting**: Implemented automatic sorting in `MemberManagementModal.jsx` to place active members at the top and soft-deleted/resigned members at the bottom while strictly maintaining their original addition order within each group.
- **Git Commit**: `536cbf4` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.2 - Dynamic Repeat Options & Multiple Notifications Management
- **Dynamic Date Labels**: Implemented `getRepeatOptionsForDate` to dynamically generate day-specific options (*Saturday each week*, *1st Saturday each month*, *Every month on the 5*) based on event start date.
- **Custom Repeat Panel**: Integrated Custom Repeat sub-panel for custom interval (repeat every N day/week/month/year) and custom end conditions (*Never*, *On Date*, *After N Occurrences*).
- **Multiple Notifications Triggers**: Added support for adding multiple notification reminders (`+ Add notification`) with custom values and unit selectors (*min before*, *hour before*, *day before*, *week before*).
- **Git Commit**: `a3cac21` pushed to `manudnot/member-calendar-sync-app` main branch.
- **Verification**: `npm run build` completed cleanly in 1.76s.

### Version 4.3 - Full Historical Events Import (545 Events from Dec 2024 to 2026)
- **Supabase Database Wipe & Batch Import**: Cleared demo/test events in Supabase `events` table and imported all **545 historical events** parsed from `his.txt`.
- **Strict Category & Member Rules**:
  - 🔴 **ภารกิจหมาย (`Red - #EF4444`)**: 162 events assigned to virtual member **"เวรหมาย" (`mem_wm`)**.
  - 🟣 **งานหน่วย (`Purple - #8B5CF6`)**: 124 unit events with `member_ids: []`.
  - 🟢 **ประชุม (`Emerald - #10B981`)**: 152 meeting events with `member_ids: []`.
  - 🟤 **การฝึก (`Brown - #795548`)**: 64 training events with `member_ids: []`.
  - 💗 **กิจกรรมพิเศษ (`Pink - #EC4899`)**: 30 special activity events with `member_ids: []`.
  - 🟡 **ภารกิจหน่วย (`Yellow - #F59E0B`)**: 13 unit mission events with `member_ids: []`.
- **UI Visibility & Color Engine**: Enhanced `getEventColor` helper and calendar filtering so unassigned team tasks (`member_ids: []`) render correctly across MonthGrid and DailyAgenda views.

### Version 4.4 - Fixed ReferenceError handleOpenMemberManagementModal
- **Root Cause Fix**: Resolved runtime exception in `FirstTimeUserModal.jsx` where prop `onOpenMemberManagement` referenced an undefined function identifier `handleOpenMemberManagementModal`.
- **Inline Modal Handler**: Replaced missing reference in `App.jsx` with `() => { setMemberToEdit(null); setIsMemberManagementOpen(true); }`.
- **Git Commit**: `931b007` pushed to `manudnot/member-calendar-sync-app` main branch for immediate Vercel auto-deployment.

### Version 4.5 - Database Wipe & Full Clean Historical Dataset Import
- **Database Wipe & Batch Upsert**: Wiped old events in Supabase PostgreSQL and imported all 579 clean parsed events.
- **Enhanced Accuracy Features**:
  - **Multi-alarm Triggers**: Parsed exact notification triggers (`1 day before` = 1,440 mins, multi-trigger arrays `[10, 120]`).
  - **Dedicated Meeting URLs**: Extracted Google Meet (`meet.google.com`) and Zoom (`zoom.us`) meeting links directly into dedicated `url` field and descriptions.
  - **Clean Titles**: Stripped system log prefixes (`Title updated`, `Date updated`, `URL updated`) and address line overflow.
- **Git Commit**: `b46c5d3` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.6 - Exact AM/PM Start & End Times Parsing (305 Timed Events)
- **Time Parsing Engine**: Parsed specific AM/PM timestamps (e.g. `10:00AM` - `12:00PM`, `8:30AM` - `4:00PM`) for **305 timed events** out of 579, flagging `all_day: false` and converting `start_time` / `end_time` to exact ISO timestamps.
- **All-Day Event Separation**: Preserved `all_day: true` for the 274 pure all-day events without specific hour timestamps.
- **Supabase & Vercel Sync**: Re-imported complete timed dataset to Supabase PostgreSQL database and pushed commit `8f6a462` to GitHub `main` branch.

### Version 4.7 - Fixed All-Day Toggle Override & Time Display (`isAllDayEvent`)
- **Root Cause Fix**: Identified that events loaded from Supabase PostgreSQL lacked an explicit `all_day` column, causing `editingEvent.all_day !== false` to evaluate to `true` and forcing the All-day toggle ON in `MissionModal.jsx`.
- **Smart Time Detection (`isAllDayEvent`)**: Created `isAllDayEvent(evt)` helper in `helpers.js` to inspect ISO timestamp hours (e.g. `10:00` - `12:00`). If non-zero start/end hours exist, it automatically sets `all_day = false`, turning OFF the All-day toggle and displaying the start/end time pickers cleanly in `MissionModal.jsx`, `DailyAgenda.jsx`, and `MonthGrid.jsx`.
- **Git Commit**: `51ed641` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.8 - Strict TimeTree MonthGrid Layout & Faded Timed Event Badges
- **Unified Slot Stacking (Zero Gaps)**: Combined all-day banners and timed events into a unified slot index matrix (`slotIndex: 0, 1, 2...`). Timed events on days with all-day banners now stack tightly directly underneath with zero empty space.
- **Faded Color Badges for Timed Events (`_1r1c5vl4`)**:
  - **All-Day Events**: Rendered with solid color background (`backgroundColor: evtColor`, `#ffffff` text).
  - **Timed Events**: Rendered with light faded background tint (`hexToRgba(evtColor, 0.16)`), left border line, colored bullet dot, and time text (`10:00 AM`) on the right side.
- **Git Commit**: `87c31db` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 4.9 - Optimistic UI Update & Async Supabase Confirmation
- **Instant Local UI Updates**: Updated state and `localStorage` immediately upon saving in `MissionModal.jsx` for zero-latency user interaction.
- **Async Supabase Payload & Rollback**: Sent clean schema columns to Supabase. Displayed success Toast upon server confirmation, and auto-rolled back local state if server upsert failed.
- **Git Commit**: `7b106d8` pushed to `manudnot/member-calendar-sync-app` main branch.

### Version 5.0 - Normalized `public.categories` Table Architecture & Dynamic Color Binding
- **Normalized PostgreSQL Categories Table**: Created `public.categories` (`id`, `name`, `color`, `icon`, `is_system`, `created_at`) with 6 official categories (`cat_royal`, `cat_unit`, `cat_meeting`, `cat_work`, `cat_training`, `cat_special`) and linked `category_id` in `public.events`.
- **Dynamic Category & Palette Integration**: Bound `MissionModal.jsx` Label Color options directly to `categories` state and enabled dynamic creation of new custom categories with automatic Supabase & LocalStorage sync.
- **Unified Color Engine**: Updated `getEventColor(evt, categories, members)` in `helpers.js` and `MonthGrid.jsx` to render consistent category colors across all devices.
- **Git Commit**: `614b984` pushed to `manudnot/member-calendar-sync-app` main branch.
- **Verification**: `npm run build` succeeded in 1.92s.






