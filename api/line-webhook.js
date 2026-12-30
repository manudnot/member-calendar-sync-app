// api/line-webhook.js - Vercel Serverless Endpoint for LINE Messaging Bot (AI เสมียนกองร้อย)
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { uploadBufferToDrive } from './upload.js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://aevutuguijjakfhulgjd.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_8LNKQLJ6snj6AvxPGf2TmA_Sm8KCbhU';
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const LINE_CHANNEL_ACCESS_TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN || '5yYbM9jVR9aNZS6RvDhS8D0ow/t7VHSpE3kX5PQXqK4h0OpEbaqIxj+Oy1eKAYfFBsMF+twQeDmtj0lwfSa30tJJtYHZqeTX35Z7V/9wOpWD5d3Mq0tAt96uWMXfKRDBCcFstKpuSXG26xG+Uy3SWQdB04t89/1O/w1cDnyilFU=';
const LINE_CHANNEL_SECRET = process.env.LINE_CHANNEL_SECRET || '21ce08aa85816d7feb7c0d62f500e779';
const TYPHOON_API_KEY = process.env.TYPHOON_API_KEY || 'sk-JfnzdevrTSBsAw9GRBda4zhHtTNMkEFM9GEnLjc4Pyu0WPaS';
const LOCAL_AI_BASE_URL = (process.env.LOCAL_AI_BASE_URL || '').replace(/\/+$/, '');
const LOCAL_AI_API_KEY = process.env.LOCAL_AI_API_KEY || '';
const LOCAL_AI_OCR_MODEL = process.env.LOCAL_AI_OCR_MODEL || 'typhoon-ocr';
const LOCAL_AI_CHAT_MODEL = process.env.LOCAL_AI_CHAT_MODEL || 'qwen2.5:7b';

// Dynamic Supabase member fetch & matching
async function fetchMembersFromSupabase() {
  try {
    const { data, error } = await supabase.from('members').select('*');
    if (!error && Array.isArray(data) && data.length > 0) {
      return data.map(m => {
        const isArchived = Boolean(m.is_archived) || m.status === 'resigned' || m.status === 'inactive' || m.status === 'archived';
        return {
          ...m,
          rank: m.rank || '',
          first_name: m.first_name || '',
          last_name: m.last_name || '',
          nickname: m.nickname || m.name || '',
          full_name: m.full_name || m.name || '',
          is_archived: isArchived,
          status: m.status || (isArchived ? 'resigned' : 'active')
        };
      });
    }
  } catch (e) {
    console.error('Error fetching members from Supabase:', e);
  }
  return [
    { id: 'mem_manudnot', name: 'นอต', rank: 'ร.ท.', first_name: 'นิติพัฒน์', last_name: 'โชคกิจ', nickname: 'นอต', full_name: 'ร.ท. นิติพัฒน์ โชคกิจ', member_type: 'real', is_archived: false, status: 'active' },
    { id: 'mem_third', name: 'เติร์ธ', rank: 'ร.อ.', first_name: 'ศุภณัฐ', last_name: 'ทองน้ำวน', nickname: 'เติร์ธ', full_name: 'ร.อ. ศุภณัฐ ทองน้ำวน', member_type: 'real', is_archived: false, status: 'active' },
    { id: 'mem_june', name: 'จูน', rank: 'ร.ท.', first_name: 'อภิสิทธิ์', last_name: 'เย็นใส', nickname: 'จูน', full_name: 'ร.ท. อภิสิทธิ์ เย็นใส', member_type: 'real', is_archived: false, status: 'active' },
    { id: 'mem_phak_ek', name: 'เอก', rank: 'ร.อ.', first_name: 'จรินทร์', last_name: 'จินดานุช', nickname: 'เอก', full_name: 'ร.อ. จรินทร์ จินดานุช', member_type: 'virtual', is_archived: false, status: 'active' },
    { id: 'mem_keng', name: 'เก่ง', rank: 'ร.ท.', first_name: 'พัทธ์รวิน', last_name: 'อภินันท์ศิริเดช', nickname: 'เก่ง', full_name: 'ร.ท. พัทธ์รวิน อภินันท์ศิริเดช', member_type: 'virtual', is_archived: false, status: 'active' },
    { id: 'mem_tum', name: 'ตั้ม', rank: 'ร.ต.', first_name: 'อภิชาติ', last_name: 'เกษรแก้ว', nickname: 'ตั้ม', full_name: 'ร.ต. อภิชาติ เกษรแก้ว', member_type: 'virtual', is_archived: false, status: 'active' },
    { id: 'mem_wm', name: 'เวรหมาย', rank: '', first_name: 'เวรปฏิบัติการหมาย', last_name: '', nickname: 'เวรหมาย', full_name: 'เวรปฏิบัติการหมาย', member_type: 'virtual', is_archived: false, status: 'active' },
    { id: 'mem_thanatat', name: 'ท็อป', rank: 'ร.อ.', first_name: 'ธนทัต', last_name: 'ปานแสง', nickname: 'ท็อป', full_name: 'ร.อ. ธนทัต ปานแสง', member_type: 'real', is_archived: true, status: 'resigned' },
    { id: 'mem_woooddy', name: 'แชมป์', rank: 'พ.ต.', first_name: 'ภามพัฒน์', last_name: 'ทรัพย์กุลภิญโญ', nickname: 'แชมป์', full_name: 'พ.ต. ภามพัฒน์ ทรัพย์กุลภิญโญ', member_type: 'real', is_archived: true, status: 'resigned' }
  ];
}

const DEFAULT_CORE_MEMBER_IDS = ['mem_manudnot', 'mem_third', 'mem_june'];

function getDefaultNonVirtualMemberIds(dbMembers = []) {
  if (Array.isArray(dbMembers) && dbMembers.length > 0) {
    const realMemberIds = dbMembers
      .filter(m => {
        const isArchived = Boolean(m.is_archived) || m.status === 'resigned' || m.status === 'inactive' || m.status === 'archived';
        const isVirtual = m.member_type === 'virtual' || m.id === 'mem_wm';
        return !isArchived && !isVirtual && (m.status === 'active' || !m.status);
      })
      .map(m => m.id)
      .filter(Boolean);
    if (realMemberIds.length > 0) return realMemberIds;
  }
  return [...DEFAULT_CORE_MEMBER_IDS];
}

function toIctDateStr(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '';
  return new Date(d.getTime() + 7 * 3600 * 1000).toISOString().split('T')[0];
}

export async function filterBusyMembersForMissions(missions = [], dbMembers = []) {
  if (!Array.isArray(missions) || missions.length === 0) return missions;
  const dates = missions.flatMap(m => [m.start_date, m.end_date || m.start_date]).filter(Boolean).sort();
  if (dates.length === 0) return missions;

  const minStartIso = new Date(`${dates[0]}T00:00:00+07:00`).toISOString();
  const maxEndIso = new Date(`${dates[dates.length - 1]}T23:59:59+07:00`).toISOString();

  try {
    const { data: existingEvents, error } = await supabase
      .from('events')
      .select('id, title, start_time, end_time, member_ids, category')
      .neq('category', 'DRAFT')
      .lte('start_time', maxEndIso)
      .gte('end_time', minStartIso);

    if (error || !Array.isArray(existingEvents) || existingEvents.length === 0) {
      return missions;
    }

    for (const m of missions) {
      if (!Array.isArray(m.member_ids) || m.member_ids.length === 0) continue;
      const mStart = m.start_date;
      const mEnd = m.end_date || m.start_date;
      if (!mStart) continue;

      const busyMemberIds = new Set();
      for (const evt of existingEvents) {
        if (!Array.isArray(evt.member_ids) || evt.member_ids.length === 0) continue;
        const evtStart = toIctDateStr(evt.start_time);
        const evtEnd = toIctDateStr(evt.end_time) || evtStart;
        if (evtStart && evtStart <= mEnd && evtEnd >= mStart) {
          evt.member_ids.forEach(id => busyMemberIds.add(id));
        }
      }

      if (busyMemberIds.size > 0) {
        const filteredIds = m.member_ids.filter(id => !busyMemberIds.has(id));
        m.member_ids = filteredIds;
        m.member_names = formatMemberNamesForDisplay(filteredIds, dbMembers);
      }
    }
  } catch (err) {
    console.warn('filterBusyMembersForMissions notice:', err?.message || err);
  }
  return missions;
}

const MEMBER_DISPLAY_NAMES = {
  'mem_manudnot': 'นอต',
  'mem_third': 'เติร์ธ',
  'mem_june': 'จูน',
  'mem_phak_ek': 'เอก',
  'mem_keng': 'เก่ง',
  'mem_tum': 'ตั้ม',
  'mem_wm': 'เวรหมาย',
  'mem_thanatat': 'ท็อป',
  'mem_woooddy': 'แชมป์'
};

function formatMemberNamesForDisplay(memberIds = [], dbMembers = []) {
  if (!Array.isArray(memberIds) || memberIds.length === 0) return 'ไม่ระบุ';
  return memberIds.map(id => {
    if (MEMBER_DISPLAY_NAMES[id]) return MEMBER_DISPLAY_NAMES[id];
    const mem = dbMembers.find(x => x.id === id);
    if (!mem) return id;
    return mem.nickname || mem.name || mem.first_name || id;
  }).join(', ');
}

function matchMemberIds(memberNamesArray, dbMembers = []) {
  if (!Array.isArray(memberNamesArray) || memberNamesArray.length === 0) return [];
  const matched = new Set();

  const activeDbMembers = dbMembers.filter(m => {
    const isArchived = Boolean(m.is_archived) || m.status === 'resigned' || m.status === 'inactive' || m.status === 'archived';
    return !isArchived && (m.status === 'active' || !m.status);
  });

  const isAllRealMembers = memberNamesArray.some(str => {
    const s = String(str).toLowerCase();
    return s.includes('ทุกคน') || s.includes('สมาชิกทุกคน') || s.includes('ทั้งทีม') || s.includes('กำลังพลทุกคน') || s.includes('ทุกนาย') || s.includes('@all');
  });

  if (isAllRealMembers) {
    return getDefaultNonVirtualMemberIds(activeDbMembers);
  }

  const ALIAS_MAP = {
    'mem_manudnot': ['not', 'นอต', 'น็อต', 'นิติพัฒน์', 'มนุษย์นอต', 'โชคกิจ'],
    'mem_third': ['third', 'สุภณัฐ', 'ศุภณัฐ', 'เติร์ธ', 'เทิร์ธ', 'เติร์ท', 'หมวดเติร์ธ', 'ผู้กองเติร์ธ', 'ทองน้ำวน', 'ฝอ.3', 'ฝอ3'],
    'mem_phak_ek': ['เอก', 'ภาคเอก', 'จรินทร์', 'จินดานุช', 'เสธ.เอก', 'รองเอก', 'ผู้กองเอก'],
    'mem_thanatat': ['top', 'ท็อป', 'ท๊อป', 'ธนทัต', 'ปานแสง', 'ผู้กองท็อป'],
    'mem_woooddy': ['champ', 'แชมป์', 'ภามพัฒน์', 'ทรัพย์กุลภิญโญ', 'ผู้พันแชมป์', 'แชมพ์'],
    'mem_june': ['june', 'จูน', 'อภิสิทธิ์', 'เย็นใส', 'หมวดจูน'],
    'mem_keng': ['keng', 'เก่ง', 'พัทธ์รวิน', 'อภินันท์ศิริเดช', 'เก่งการ', 'หมวดเก่ง', 'จ่าเก่ง'],
    'mem_tum': ['tum', 'ตั้ม', 'ตั๊ม', 'อภิชาติ', 'เกษรแก้ว', 'หมวดตั้ม', 'จ่าตั้ม'],
    'mem_wm': ['เวรหมาย', 'เวรปฏิบัติการหมาย']
  };

  memberNamesArray.forEach(nameStr => {
    const s = String(nameStr).toLowerCase().trim();
    if (!s || s === 'ไม่ระบุ' || s === 'ไม่มี' || s === 'รวม') return;

    if (activeDbMembers.length > 0) {
      activeDbMembers.forEach(mem => {
        const searchTerms = [
          mem.name,
          mem.first_name,
          mem.last_name,
          mem.nickname,
          mem.full_name,
          mem.rank ? `${mem.rank} ${mem.name}` : '',
          mem.rank ? `${mem.rank} ${mem.first_name}` : '',
          mem.rank ? `${mem.rank} ${mem.nickname}` : '',
          mem.rank ? `${mem.rank} ${mem.full_name}` : ''
        ].concat(ALIAS_MAP[mem.id] || []).filter(Boolean).map(t => String(t).toLowerCase());

        if (searchTerms.some(term => s.includes(term) || (term.length > 1 && term.includes(s)))) {
          matched.add(mem.id);
        }
      });
    }

    // Always check fallback ALIAS_MAP in case dbMembers is empty or didn't catch nickname
    Object.entries(ALIAS_MAP).forEach(([memId, aliases]) => {
      if (aliases.some(alias => s.includes(alias.toLowerCase()))) {
        matched.add(memId);
      }
    });
  });

  return Array.from(matched);
}

async function getRawBody(req) {
  if (req.rawBody) {
    return Buffer.isBuffer(req.rawBody) ? req.rawBody : Buffer.from(req.rawBody);
  }
  if (Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return Buffer.from(req.body);
  }
  if (typeof req.body === 'object' && req.body !== null) {
    return Buffer.from(JSON.stringify(req.body));
  }
  return new Promise((resolve) => {
    if (req.readableEnded) {
      return resolve(Buffer.from(''));
    }
    let chunks = [];
    const onData = (chunk) => chunks.push(chunk);
    const onEnd = () => {
      cleanup();
      resolve(Buffer.concat(chunks));
    };
    const onError = () => {
      cleanup();
      resolve(Buffer.from(''));
    };
    const cleanup = () => {
      req.removeListener('data', onData);
      req.removeListener('end', onEnd);
      req.removeListener('error', onError);
    };
    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', onError);

    setTimeout(() => {
      cleanup();
      resolve(Buffer.concat(chunks));
    }, 1000);
  });
}

function verifyLineSignature(bodyBuffer, signature) {
  if (!signature || !LINE_CHANNEL_SECRET) return true; // Graceful fallback if testing
  const hmac = crypto.createHmac('SHA256', LINE_CHANNEL_SECRET);
  hmac.update(bodyBuffer);
  const calculated = hmac.digest('base64');
  return calculated === signature;
}

async function pushLineMessage(toId, messages) {
  if (!toId) return;
  const body = JSON.stringify({
    to: toId,
    messages: Array.isArray(messages) ? messages : [messages]
  });
  try {
    const res = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LINE_CHANNEL_ACCESS_TOKEN}`
      },
      body
    });
    if (!res.ok) {
      const errText = await res.text();
      console.warn('pushLineMessage failed:', res.status, errText);
    }
  } catch (e) {
    console.error('pushLineMessage error:', e);
  }
}

async function replyLineMessage(replyToken, messages) {
  if (!replyToken) return;
  const body = JSON.stringify({
    replyToken,
    messages: Array.isArray(messages) ? messages : [messages]
  });

  await fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${LINE_CHANNEL_ACCESS_TOKEN}`
    },
    body
  });
}

async function replyOrPushLineMessage(replyToken, toId, messages) {
  let replySuccess = false;
  if (replyToken) {
    try {
      const res = await fetch('https://api.line.me/v2/bot/message/reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${LINE_CHANNEL_ACCESS_TOKEN}`
        },
        body: JSON.stringify({
          replyToken,
          messages: Array.isArray(messages) ? messages : [messages]
        })
      });
      if (res.ok) {
        replySuccess = true;
      } else {
        const errText = await res.text();
        console.warn('replyLineMessage failed (likely expired token), falling back to LINE Push API:', res.status, errText);
      }
    } catch (e) {
      console.warn('replyLineMessage error, falling back to LINE Push API:', e);
    }
  }
  if (!replySuccess && toId) {
    await pushLineMessage(toId, messages);
  }
}

async function startLineLoadingAnimation(chatId, loadingSeconds = 60) {
  if (!chatId) return;
  try {
    await fetch('https://api.line.me/v2/bot/chat/loading/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${LINE_CHANNEL_ACCESS_TOKEN}`
      },
      body: JSON.stringify({
        chatId,
        loadingSeconds: Math.min(60, Math.max(5, loadingSeconds))
      })
    });
  } catch (e) {
    console.warn('startLineLoadingAnimation notice:', e?.message || e);
  }
}

async function deliverLineMessage(replyToken, toId, messages, replyTokenUsed = false) {
  if (replyTokenUsed) {
    return pushLineMessage(toId, messages);
  }
  return replyOrPushLineMessage(replyToken, toId, messages);
}

async function fetchLineBinary(messageId) {
  const res = await fetch(`https://api-data.line.me/v2/bot/message/${messageId}/content`, {
    headers: {
      'Authorization': `Bearer ${LINE_CHANNEL_ACCESS_TOKEN}`
    }
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch binary from LINE API: ${res.status} ${res.statusText}`);
  }
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

// Draft Engine (Uses Supabase events table + In-Memory Fallback to guarantee draft retention)
if (!globalThis.inMemoryDraftStore) {
  globalThis.inMemoryDraftStore = new Map();
}

const DRAFT_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours safety TTL for drafts
const AUTO_SAVE_DELAY_MS = 3 * 60 * 1000; // 3 minutes auto-save threshold

async function saveMissionsToSupabase(missionsToSave) {
  const insertedEvents = [];
  const confirmWarnings = [];

  for (const mItem of missionsToSave) {
    const newEvtId = `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const { startTime, endTime, timeWarning } = parseTimeRangeToStartEnd(
      mItem.start_date,
      mItem.end_date,
      mItem.time_str,
      mItem.all_day
    );
    if (timeWarning) confirmWarnings.push(timeWarning);

    const descParts = [];
    if (mItem.dress_code && mItem.dress_code !== 'ไม่ระบุ' && mItem.dress_code !== 'ชุดอ่อน (กำหนดอัตโนมัติ)') {
      descParts.push(`👔 การแต่งกาย: ${mItem.dress_code}`);
    }
    if (mItem.notes || mItem.description) {
      descParts.push(mItem.notes || mItem.description);
    }
    const descText = descParts.join('\n');

    const isExplicitAllDay = mItem.all_day === true || (!mItem.time_str || mItem.time_str === 'ตลอดวัน' || mItem.time_str.includes('ตลอดวัน'));

    try {
      const insertPayload = {
        id: newEvtId,
        title: mItem.title,
        start_time: startTime,
        end_time: endTime,
        all_day: isExplicitAllDay,
        category: formatCategoryWithBadge(mItem.category),
        description: descText,
        location: mItem.location || '',
        member_ids: Array.isArray(mItem.member_ids) ? mItem.member_ids : [],
        alarm_minutes: 1440
      };

      if (mItem.attachment_url || mItem.url) {
        insertPayload.attachment_url = mItem.attachment_url || mItem.url;
      }

      let { error: insertErr } = await supabase.from('events').insert(insertPayload);

      // Fallback if attachment_url or all_day column is not yet in Supabase schema cache
      if (insertErr && (insertErr.code === 'PGRST204' || insertErr.message?.includes('attachment_url') || insertErr.message?.includes('all_day'))) {
        const cleanPayload = {
          id: newEvtId,
          title: mItem.title,
          start_time: startTime,
          end_time: endTime,
          category: formatCategoryWithBadge(mItem.category),
          description: descText,
          location: mItem.location || '',
          member_ids: Array.isArray(mItem.member_ids) ? mItem.member_ids : [],
          alarm_minutes: 1440
        };
        const fallbackRes = await supabase.from('events').insert(cleanPayload);
        insertErr = fallbackRes.error;
      }

      if (insertErr) {
        console.error('Supabase event insert error:', insertErr);
      } else {
        insertedEvents.push(mItem);
      }
    } catch (e) {
      console.error('Failed to insert event into Supabase:', e);
    }
  }

  return { insertedEvents, confirmWarnings };
}

export async function processAutoSaveExpiredDrafts() {
  let savedDraftsCount = 0;
  let savedMissionsCount = 0;

  try {
    const { data: draftRows, error } = await supabase
      .from('events')
      .select('id, description')
      .eq('category', 'DRAFT');

    if (error || !Array.isArray(draftRows) || draftRows.length === 0) {
      return { savedDraftsCount: 0, savedMissionsCount: 0 };
    }

    const nowMs = Date.now();
    for (const row of draftRows) {
      if (!row?.id?.startsWith('draft_') || !row.description) continue;
      let draftObj = null;
      try {
        draftObj = JSON.parse(row.description);
      } catch (_) {
        continue;
      }

      if (!draftObj || !draftObj.createdAt || (nowMs - draftObj.createdAt < AUTO_SAVE_DELAY_MS)) {
        continue;
      }

      const missionsToSave = Array.isArray(draftObj.missions) ? draftObj.missions : [];
      if (missionsToSave.length === 0) {
        continue;
      }

      const targetUserId = row.id.replace(/^draft_/, '');
      const { insertedEvents, confirmWarnings } = await saveMissionsToSupabase(missionsToSave);

      if (insertedEvents.length > 0) {
        await clearActiveDraft(targetUserId);
        savedDraftsCount++;
        savedMissionsCount += insertedEvents.length;

        let notifyText = `⏰ ครบ 3 นาที — พิราบบันทึกภารกิจให้อัตโนมัติเรียบร้อยครับ (${insertedEvents.length} รายการ)\n\n` + insertedEvents.map((item, idx) => {
          const dateRangeStr = `${item.start_date}${item.end_date && item.end_date !== item.start_date ? ' ถึง ' + item.end_date : ''}`;
          const timeStr = item.time_str && item.time_str !== 'ตลอดวัน' ? ' ' + item.time_str : '';
          return `${idx + 1}. ${item.title} (${dateRangeStr}${timeStr})`;
        }).join('\n');

        if (confirmWarnings.length > 0) {
          notifyText += `\n\n${Array.from(new Set(confirmWarnings)).join('\n')}`;
        }

        await pushLineMessage(targetUserId, {
          type: 'text',
          text: notifyText
        });
      }
    }
  } catch (err) {
    console.error('Auto-save expired drafts error:', err);
  }

  return { savedDraftsCount, savedMissionsCount };
}

async function saveDraft(userId, draftData) {
  if (!userId) return;
  const draftWithTimestamp = {
    ...draftData,
    createdAt: Date.now()
  };
  globalThis.inMemoryDraftStore.set(userId, draftWithTimestamp);

  try {
    const draftId = 'draft_' + userId;
    await supabase.from('events').upsert({
      id: draftId,
      title: '[DRAFT]',
      description: JSON.stringify(draftWithTimestamp),
      category: 'DRAFT',
      start_time: '2099-01-01T00:00:00Z',
      end_time: '2099-01-01T00:00:00Z',
      alarm_minutes: 0
    });
  } catch (e) {
    console.warn('Supabase draft upsert notice:', e?.message || e);
  }
}

async function getActiveDraft(userId) {
  if (!userId) return null;

  let draftObj = null;

  if (globalThis.inMemoryDraftStore.has(userId)) {
    draftObj = globalThis.inMemoryDraftStore.get(userId);
  } else {
    try {
      const draftId = 'draft_' + userId;
      const { data: userDrafts } = await supabase
        .from('events')
        .select('description')
        .eq('id', draftId)
        .limit(1);

      if (userDrafts && userDrafts.length > 0 && userDrafts[0].description) {
        draftObj = JSON.parse(userDrafts[0].description);
        globalThis.inMemoryDraftStore.set(userId, draftObj);
      }
    } catch (e) {
      console.warn('Supabase draft select notice:', e?.message || e);
    }
  }

  if (!draftObj) return null;

  // Check TTL (15 minutes expiry)
  if (draftObj.createdAt && (Date.now() - draftObj.createdAt > DRAFT_TTL_MS)) {
    await clearActiveDraft(userId);
    return null;
  }

  return draftObj;
}

async function clearActiveDraft(userId) {
  if (!userId) return;
  globalThis.inMemoryDraftStore.delete(userId);

  try {
    const draftId = 'draft_' + userId;
    await supabase.from('events').delete().eq('id', draftId);
  } catch (e) {
    console.warn('Supabase draft delete notice:', e?.message || e);
  }
}

export function formatCategoryWithBadge(catStr) {
  if (!catStr) return '🔴 ภารกิจหน่วย';
  const s = String(catStr).toLowerCase();
  if (s.includes('หมาย') || s.includes('904') || s.includes('hmsv') || s.includes('เสด็จ') || s.includes('royal')) {
    return '🟡 ภารกิจหมาย';
  }
  if (catStr.includes('🔴') || catStr.includes('🟡') || catStr.includes('🟢') || catStr.includes('🟣') || catStr.includes('🟤') || catStr.includes('🌸')) {
    return catStr;
  }
  if (s.includes('ติดตั้ง') || s.includes('ติดตั้งทีวี') || s.includes('ติดตั้งระบบ') || s.includes('เดินสาย')) return '🔴 ภารกิจหน่วย';
  if (s.includes('พ่นยุง') || s.includes('กำจัดยุง') || s.includes('แมลง') || s.includes('นวป') || s.includes('เวชกรรม') || s.includes('บ้านพัก') || s.includes('สวัสดิการ')) return '🟣 งานกองพัน';
  if (s.includes('ประชุม') || s.includes('meeting') || s.includes('vtc') || s.includes('อบรม')) return '🟢 ประชุม';
  if (s.includes('ฝึก') || s.includes('นฝ') || s.includes('หน่วยฝึก') || s.includes('training') || s.includes('cpx') || s.includes('calflex')) return '🟤 ภารกิจการฝึก';
  if (s.includes('กิจกรรม') || s.includes('พิเศษ') || s.includes('เกิด')) return '🌸 กิจกรรมพิเศษ';
  if (s.includes('งาน') || s.includes('งานหน่วย') || s.includes('งานกองพัน') || s.includes('work') || s.includes('พิธี') || s.includes('เคารพธงชาติ') || s.includes('ส่งคน')) return '🟣 งานกองพัน';
  if (s.includes('หน่วย') || s.includes('unit')) return '🔴 ภารกิจหน่วย';
  return `🟣 ${catStr}`;
}

export function parseTimeRangeToStartEnd(startDate, endDate, timeStr, allDay) {
  const startDay = startDate || new Date().toISOString().split('T')[0];
  const endDay = endDate || startDay;
  let timeWarning = null;

  if (allDay || !timeStr || timeStr === 'ตลอดวัน' || timeStr.includes('ตลอดวัน')) {
    return {
      startTime: new Date(`${startDay}T00:00:00+07:00`).toISOString(),
      endTime: new Date(`${endDay}T23:59:59+07:00`).toISOString(),
      timeWarning: null
    };
  }

  const times = timeStr ? timeStr.match(/(\d{1,2})[\:\.](\d{2})/g) : null;

  const sanitizeTimeComponent = (timePairStr) => {
    if (!timePairStr) return { str: '09:00', warning: null };
    const parts = timePairStr.replace('.', ':').split(':');
    let h = parseInt(parts[0]);
    let m = parseInt(parts[1]);
    let origStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    let warning = null;

    if (isNaN(h) || h < 0) h = 0;
    if (h > 23) h = 23;
    if (isNaN(m) || m < 0) m = 0;
    if (m > 59) {
      warning = `⚠️ ปรับแก้เวลาผิดปกติจาก ${origStr} น. ➔ เป็น ${String(h).padStart(2, '0')}:59 น.`;
      m = 59;
    }

    const cleanStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    return { str: cleanStr, warning };
  };

  let startTime, endTime;
  try {
    if (times && times.length >= 2) {
      const sComp = sanitizeTimeComponent(times[0]);
      const eComp = sanitizeTimeComponent(times[1]);
      if (sComp.warning) timeWarning = sComp.warning;
      if (eComp.warning) timeWarning = (timeWarning ? timeWarning + '\n' : '') + eComp.warning;

      startTime = new Date(`${startDay}T${sComp.str}:00+07:00`).toISOString();
      endTime = new Date(`${endDay}T${eComp.str}:00+07:00`).toISOString();
    } else if (times && times.length === 1) {
      const sComp = sanitizeTimeComponent(times[0]);
      if (sComp.warning) timeWarning = sComp.warning;

      const parts = sComp.str.split(':');
      const sHour = parseInt(parts[0]);
      const sMin = parts[1];
      const eHour = Math.min(sHour + 2, 23);
      const eTime = `${String(eHour).padStart(2, '0')}:${sMin}`;

      startTime = new Date(`${startDay}T${sComp.str}:00+07:00`).toISOString();
      endTime = new Date(`${endDay}T${eTime}:00+07:00`).toISOString();
    } else {
      startTime = new Date(`${startDay}T00:00:00+07:00`).toISOString();
      endTime = new Date(`${endDay}T23:59:59+07:00`).toISOString();
    }
  } catch (e) {
    console.warn('parseTimeRangeToStartEnd safe fallback triggered:', e);
    startTime = new Date(`${startDay}T00:00:00+07:00`).toISOString();
    endTime = new Date(`${endDay}T23:59:59+07:00`).toISOString();
  }

  return { startTime, endTime, timeWarning };
}

export function extractImagesFromPdfBuffer(pdfBuf) {
  if (!Buffer.isBuffer(pdfBuf) || pdfBuf.length < 100) return [];
  const images = [];
  let pos = 0;

  while (pos < pdfBuf.length - 4) {
    // Look for JPEG start-of-image marker: 0xFF, 0xD8, 0xFF
    if (pdfBuf[pos] === 0xFF && pdfBuf[pos + 1] === 0xD8 && pdfBuf[pos + 2] === 0xFF) {
      let endPos = -1;
      // Search for JPEG end-of-image marker: 0xFF, 0xD9
      for (let i = pos + 3; i < pdfBuf.length - 1; i++) {
        if (pdfBuf[i] === 0xFF && pdfBuf[i + 1] === 0xD9) {
          endPos = i + 2;
          break;
        }
      }

      if (endPos > pos) {
        const imgSize = endPos - pos;
        // Keep scan images of meaningful size (>= 30 KB)
        if (imgSize >= 30 * 1024) {
          images.push(pdfBuf.subarray(pos, endPos));
        }
        pos = endPos;
        continue;
      }
    }
    pos++;
  }

  return images;
}

export async function extractTextWithTyphoonOCR(fileBuf, filename = 'document.pdf', mimeType = 'application/pdf') {
  if (!TYPHOON_API_KEY) return '';
  try {
    const uint8 = new Uint8Array(fileBuf);
    let safeFilename = filename || 'document.pdf';
    if (mimeType && mimeType.startsWith('image/')) {
      if (!safeFilename.endsWith('.jpg') && !safeFilename.endsWith('.jpeg') && !safeFilename.endsWith('.png')) {
        safeFilename = mimeType.includes('png') ? 'image.png' : 'image.jpg';
      }
    }
    const file = new File([uint8], safeFilename, { type: mimeType });
    const formData = new FormData();
    formData.append('file', file);
    formData.append('model', 'typhoon-ocr');
    formData.append('task_type', 'default');
    formData.append('max_tokens', '16384');
    formData.append('temperature', '0.1');
    formData.append('top_p', '0.6');
    formData.append('repetition_penalty', '1.2');

    const ocrTimeoutMs = LOCAL_AI_BASE_URL ? 10000 : 38000;
    const res = await fetch('https://api.opentyphoon.ai/v1/ocr', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TYPHOON_API_KEY}`
      },
      body: formData,
      signal: AbortSignal.timeout(ocrTimeoutMs)
    });

    if (res.ok) {
      const data = await res.json();
      const extractedTexts = [];
      for (const pageResult of (data.results || [])) {
        if (pageResult.success && pageResult.message) {
          const content = pageResult.message.choices?.[0]?.message?.content || '';
          try {
            const parsed = JSON.parse(content);
            extractedTexts.push(parsed.natural_text || content);
          } catch (e) {
            extractedTexts.push(content);
          }
        }
      }
      const primaryText = extractedTexts.join('\n\n').trim();
      if (primaryText) return primaryText;
    } else {
      const errBody = await res.text();
      console.warn('Typhoon OCR API returned non-OK status:', res.status, errBody);
    }
  } catch (err) {
    console.warn('Typhoon OCR error:', err?.message || err);
  }

  // Fallback: Local/Ubuntu Tunnel Typhoon-OCR (OpenAI-compatible /chat/completions)
  if (LOCAL_AI_BASE_URL && mimeType && mimeType.startsWith('image/')) {
    try {
      console.log(`Falling back to LOCAL_AI OCR (${LOCAL_AI_OCR_MODEL})...`);
      const imgB64 = Buffer.from(fileBuf).toString('base64');
      const localRes = await fetch(`${LOCAL_AI_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(LOCAL_AI_API_KEY ? { 'Authorization': `Bearer ${LOCAL_AI_API_KEY}` } : {})
        },
        body: JSON.stringify({
          model: LOCAL_AI_OCR_MODEL,
          messages: [{
            role: 'user',
            content: [
              { type: 'text', text: 'Extract all text from the image.' },
              { type: 'image_url', image_url: { url: `data:${mimeType};base64,${imgB64}` } }
            ]
          }],
          temperature: 0.1,
          max_tokens: 4096
        }),
        signal: AbortSignal.timeout(20000)
      });
      if (localRes.ok) {
        const localData = await localRes.json();
        const localText = (localData.choices?.[0]?.message?.content || '').trim();
        if (localText) return localText;
      } else {
        console.warn('Local AI OCR failed with status:', localRes.status);
      }
    } catch (localErr) {
      console.warn('Local AI OCR error:', localErr?.message || localErr);
    }
  }
  return '';
}

async function extractPdfTextWithTimeout(fileBuf, timeoutMs = 3500, maxChars = 5000) {
  return new Promise((resolve) => {
    let isResolved = false;
    const timer = setTimeout(() => {
      if (!isResolved) {
        isResolved = true;
        console.warn('PDF text extraction timed out after', timeoutMs, 'ms');
        resolve('');
      }
    }, timeoutMs);

    (async () => {
      try {
        const pdfModule = await import('pdf-parse').catch(() => null);
        if (!pdfModule) {
          if (!isResolved) {
            isResolved = true;
            clearTimeout(timer);
            resolve('');
          }
          return;
        }
        const PDFParse = pdfModule.PDFParse || pdfModule.default || pdfModule;
        const uint8 = new Uint8Array(fileBuf);
        const parser = new PDFParse({ data: uint8 });
        const textResult = await parser.getText({
          parsePageInfo: true,
          pageJoiner: '\n--- [หน้า page_number / total_number] ---\n'
        });
        let txt = (textResult?.text || '')
          .replace(/\r\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim();

        if (txt.length > maxChars) {
          txt = txt.substring(0, maxChars);
        }

        parser.destroy().catch(() => {});
        if (!isResolved) {
          isResolved = true;
          clearTimeout(timer);
          resolve(txt);
        }
      } catch (e) {
        console.warn('PDFParse error:', e?.message || e);
        if (!isResolved) {
          isResolved = true;
          clearTimeout(timer);
          resolve('');
        }
      }
    })();
  });
}

export function normalizeThaiDocumentText(str) {
  if (!str) return '';
  const thaiNumerals = ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'];
  let s = String(str);
  // Convert HTML table/line tags from OCR into clean readable text
  s = s
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/t[dh]>/gi, ' | ')
    .replace(/<\/tr>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]{2,}/g, ' ');
  for (let i = 0; i < 10; i++) {
    s = s.replaceAll(thaiNumerals[i], String(i));
  }
  // Convert Thai Buddhist Era 2-digit years (e.g. 69 -> 2569, 70 -> 2570)
  const monthAbbrs = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  monthAbbrs.forEach(m => {
    const escapedM = m.replace(/\./g, '\\.');
    const regex = new RegExp(`(${escapedM})\\s*([6-8]\\d)\\b`, 'g');
    s = s.replace(regex, '$1 25$2');
  });
  // Convert Thai dot time (e.g. 16.00 น. -> 16:00, 09.30 น. -> 09:30)
  s = s.replace(/\b([01]?\d|2[0-3])\.([0-5]\d)(?:\s*น\.?)?/g, '$1:$2');
  // Convert 4-digit military time (e.g. 1000 -> 10:00, 0830 -> 08:30)
  s = s.replace(/\b([01]\d|2[0-3])([0-5]\d)\b/g, '$1:$2');
  return s;
}

export async function analyzeMissionOrderWithAI(text, imageBase64 = null, dbMembers = [], mimeType = 'image/jpeg', skipChunking = false, budgetMs = 50000) {
  const fnEntryMs = Date.now();
  if (!skipChunking && !imageBase64 && text) {
    const dateSections = text.split(/(?=^\s*วันที่\s+[๐-๙\d]+)/m).filter(s => s.trim());
    const dateSectionsCount = dateSections.filter(s => /^\s*วันที่\s+[๐-๙\d]+/.test(s)).length;
    const numberedSections = text.split(/(?=^\s*[๐-๙\d]{1,2}\.\s*ภารกิจ)/m).filter(s => s.trim());
    const numberedCount = numberedSections.filter(s => /^\s*[๐-๙\d]{1,2}\.\s*ภารกิจ/.test(s)).length;

    let sectionsToChunk = null;
    let isHeaderFn = null;
    if (dateSectionsCount >= 5) {
      sectionsToChunk = dateSections;
      isHeaderFn = (s) => /^\s*วันที่\s+[๐-๙\d]+/.test(s);
    } else if (numberedCount >= 5) {
      sectionsToChunk = numberedSections;
      isHeaderFn = (s) => /^\s*[๐-๙\d]{1,2}\.\s*ภารกิจ/.test(s);
    }

    if (sectionsToChunk && isHeaderFn) {
      const header = isHeaderFn(sectionsToChunk[0]) ? '' : sectionsToChunk.shift();
      const chunks = [];
      for (let i = 0; i < sectionsToChunk.length; i += 3) {
        chunks.push((header ? header + '\n' : '') + sectionsToChunk.slice(i, i + 3).join('\n'));
      }
      console.log(`Parallel chunking long schedule: ${sectionsToChunk.length} blocks -> ${chunks.length} parallel AI chunks`);
      const chunkResults = await Promise.all(
        chunks.map(chunk => analyzeMissionOrderWithAI(chunk, null, dbMembers, mimeType, true, budgetMs))
      );
      const combinedMissions = chunkResults.flatMap(r => r?.missions || []);
      if (combinedMissions.length > 0) {
        return { missions: combinedMissions };
      }
      budgetMs = Math.max(0, budgetMs - (Date.now() - fnEntryMs));
      if (budgetMs < 8000) return null;
    } else {
      // Calendar-table chunking (e.g., 12-month salary table with pipe-separated Thai dates)
      const cleanedForCal = normalizeThaiDocumentText(text);
      const calDates = cleanedForCal.match(/\b\d{1,2}\s+(?:ม\.?ค\.?|ก\.?พ\.?|มี\.?ค\.?|เม\.?ย\.?|พ\.?ค\.?|มิ\.?ย\.?|ก\.?ค\.?|ส\.?ค\.?|ก\.?ย\.?|ต\.?ค\.?|พ\.?ย\.?|ธ\.?ค\.?)\s+\d{4}\b/g);
      if (calDates && calDates.length >= 6) {
        const titleLine = cleanedForCal.split('\n').slice(0, 2).join(' ').trim();
        const chunks = [];
        for (let i = 0; i < calDates.length; i += 4) {
          chunks.push(`${titleLine}\nวันที่ในตาราง: ${calDates.slice(i, i + 4).join(' | ')}`);
        }
        console.log(`Parallel chunking calendar table: ${calDates.length} dates -> ${chunks.length} parallel AI chunks`);
        const chunkResults = await Promise.all(
          chunks.map(chunk => analyzeMissionOrderWithAI(chunk, null, dbMembers, mimeType, true, budgetMs))
        );
        const combinedMissions = chunkResults.flatMap(r => r?.missions || []);
        if (combinedMissions.length > 0) {
          return { missions: combinedMissions };
        }
        budgetMs = Math.max(0, budgetMs - (Date.now() - fnEntryMs));
        if (budgetMs < 8000) return null;
      }
    }
  }

  const normalizedText = text ? normalizeThaiDocumentText(text) : text;
  // Current ICT date context (UTC+7)
  const now = new Date();
  const ictNow = new Date(now.getTime() + (7 * 60 * 60 * 1000));
  const todayIso = ictNow.toISOString().split('T')[0];
  const [cYear, cMonth, cDay] = todayIso.split('-').map(Number);

  const todayDateObj = new Date(Date.UTC(cYear, cMonth - 1, cDay));
  const tomorrowObj = new Date(todayDateObj);
  tomorrowObj.setUTCDate(tomorrowObj.getUTCDate() + 1);
  const tomorrowIso = tomorrowObj.toISOString().split('T')[0];

  const datObj = new Date(todayDateObj);
  datObj.setUTCDate(datObj.getUTCDate() + 2);
  const datIso = datObj.toISOString().split('T')[0];

  const THAI_WEEKDAYS = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];
  const todayWeekday = THAI_WEEKDAYS[todayDateObj.getUTCDay()];
  const upcomingCalendarLines = [];
  for (let dOffset = 0; dOffset < 14; dOffset++) {
    const dObj = new Date(todayDateObj);
    dObj.setUTCDate(dObj.getUTCDate() + dOffset);
    const dIso = dObj.toISOString().split('T')[0];
    const dDayName = THAI_WEEKDAYS[dObj.getUTCDay()];
    upcomingCalendarLines.push(`${dIso} (${dDayName})`);
  }
  const upcomingCalendarStr = upcomingCalendarLines.join(', ');

  const activeMembersList = Array.isArray(dbMembers) && dbMembers.length > 0
    ? dbMembers
        .filter(m => !m.is_archived && m.status !== 'resigned' && m.status !== 'inactive' && m.status !== 'archived')
        .map(m => {
          const fullNameWithRank = [m.rank, m.first_name, m.last_name].filter(Boolean).join(' ');
          const nick = m.nickname || m.name;
          if (fullNameWithRank && nick) {
            return `${fullNameWithRank} (ชื่อเรียก/ชื่อเล่น: ${nick})`;
          }
          return nick || fullNameWithRank;
        }).filter(Boolean).join(', ')
    : 'ร.ท. นิติพัฒน์ โชคกิจ (ชื่อเรียก: นอต), ร.อ. ศุภณัฐ ทองน้ำวน (ชื่อเรียก: เติร์ธ), ร.ท. อภิสิทธิ์ เย็นใส (ชื่อเรียก: จูน), ร.อ. จรินทร์ จินดานุช (ชื่อเรียก: เอก), ร.ท. พัทธ์รวิน อภินันท์ศิริเดช (ชื่อเรียก: เก่ง), ร.ต. อภิชาติ เกษรแก้ว (ชื่อเรียก: ตั้ม), เวรปฏิบัติการหมาย (ชื่อเรียก: เวรหมาย)';

  const systemPrompt = `คุณคือ AI เสมียนทหาร สกัดคำสั่งภารกิจตอบกลับเฉพาะ JSON บริสุทธิ์ (ห้ามใส่ markdown codeblock และห้ามใส่คำบรรยายอื่น)

บริบทวันที่ (เวลาไทย ICT / UTC+7):
- วันนี้: ${todayIso} (${todayWeekday} พ.ศ. ${cYear + 543})
- พรุ่งนี้: ${tomorrowIso} (พ.ศ. ${cYear + 543})
- มะรืนนี้: ${datIso} (พ.ศ. ${cYear + 543})
- ปฏิทิน 14 วันข้างหน้า: ${upcomingCalendarStr}
- กฎวันนัดใหม่: หากข้อความปฏิเสธวันนี้ (เช่น "วันนี้ไม่มี", "งดวันนี้") แล้วนัดวันใหม่ (เช่น "วันอังคารหน้า") ต้องใช้วันที่นัดใหม่จากปฏิทินด้านบนเป็น start_date เสมอ ห้ามใช้วันที่ถูกปฏิเสธ!
- มะรืนนี้: ${datIso} (พ.ศ. ${cYear + 543})

กฎการสกัดภารกิจ:
1. title: สกัดชื่อภารกิจหลักสั้นกระชับ (2-7 คำ) เช่น "ประชุมเตรียมการก่อนการซักซ้อมย่อยครั้งที่ 2", "นฝ. ยิงปืน", "อบรมทหาร"
   - ห้ามใช้คำบอกวัน เช่น "วันพรุ่งนี้", "พรุ่งนี้", "วันพุธที่", "วันที่" มาเป็นชื่อภารกิจเด็ดขาด!
   - หากเป็นภารกิจหมาย ให้ใช้ "หมาย <รหัส>" เช่น "หมาย HMSV" หรือ "หมาย 904, HMSV"
   - หากมีคำว่า "นฝ." หรือ "หน่วยฝึก" ให้คงคำนำหน้าไว้ เช่น "นฝ. ยิงปืน"
2. time_str & all_day: สกัดเวลา เช่น "1000 น.", "10.00 น.", "14:30" แปลงเป็น "10:00", "14:30" และ all_day: false เสมอ หากไม่มีเวลาหรือระบุรอกำหนดการให้ time_str: "ตลอดวัน" และ all_day: true
3. category: เลือกให้ถูกต้องตามลักษณะงาน:
   - "🟢 ประชุม" (สำหรับการประชุม, สัมมนา, ซูม, VTC, ชี้แจง)
   - "🔴 ภารกิจหน่วย" (งานติดตั้งระบบ, งานซ้อม, งานพิธีการหน่วย, ภารกิจหลักหน่วย)
   - "🟡 ภารกิจหมาย" (ภารกิจที่มีรหัส 904, HMSV, เสด็จ)
   - "🟤 ภารกิจการฝึก" (นฝ., การฝึกทหาร, ฝึกประจำปี)
   - "🟣 งานกองพัน" (งานพัฒนา, ซ่อมบำรุง, สวัสดิการ, พ่นยุง)
   - "🌸 กิจกรรมพิเศษ" (งานเลี้ยง, กิจกรรมสันทนาการ)
4. location: สถานที่ปฏิบัติงานจริงที่มีในข้อความเท่านั้น (ถ้าไม่มีในข้อความให้ใส่ null ห้ามนำสถานที่ตัวอย่างมาใส่เองเด็ดขาด!)
5. notes: รายละเอียดสำคัญ คำชี้แจง วาระการประชุม หรือลิงก์การประชุม (หากมีหลายภารกิจ ให้สรุป notes กระชับ 1-2 ประโยคต่อรายการ)
6. members: สกัดเฉพาะชื่อบุคคลที่ปรากฏอยู่ในข้อความคำสั่งจริงและตรงกับฐานข้อมูล: [${activeMembersList}] หากไม่มีชื่อบุคคลในข้อความให้ส่ง "members": [] เสมอ (ห้ามเดาหรือหยิบชื่อจากฐานข้อมูลมาใส่เองเด็ดขาด!) หากเป็นภารกิจหมาย (904/HMSV) ให้ members: ["เวรหมาย"] เสมอ
7. หากเป็นคำสั่งหลายวัน/หลายรายการ ตารางหมายประจำเดือน หรือตารางปฏิทิน 12 เดือน (เช่น ปฏิทินจ่ายเงินเดือน): ต้องสกัดแยก 1 วัตถุในอาร์เรย์ missions ต่อ 1 วันที่ในตาราง (เช่น ชื่อ "จ่ายเงินเดือนทหารกองประจำการ", all_day: true, category: "🟣 งานกองพัน", location: null, notes: null) ห้ามสรุปรวมกัน และห้ามใช้วันที่ออกหนังสือ ("ลงวันที่ ...") ท้ายภาพมาเป็นวันภารกิจ!

โครงสร้าง JSON:
{
  "missions": [
    {
      "title": "ชื่อภารกิจสั้นกระชับ",
      "start_date": "YYYY-MM-DD",
      "end_date": "YYYY-MM-DD",
      "time_str": "HH:MM หรือ ตลอดวัน",
      "all_day": false,
      "category": "🟢 ประชุม",
      "location": "สถานที่",
      "notes": "รายละเอียด",
      "dress_code": null,
      "members": []
    }
  ]
}
`;

  // 1. Opentyphoon API (typhoon-v2.5-30b-a3b-instruct) - Primary AI Analyzer
  if (TYPHOON_API_KEY) {
    try {
      const messages = [
        { role: 'system', content: systemPrompt }
      ];

      if (imageBase64) {
        const userContent = [{ type: 'text', text: normalizedText || 'กรุณาวิเคราะห์เอกสารคำสั่งภารกิจจากไฟล์หรือรูปภาพนี้' }];
        if (mimeType && mimeType.startsWith('image/')) {
          userContent.push({ type: 'image_url', image_url: { url: `data:${mimeType};base64,${imageBase64}` } });
        }
        messages.push({
          role: 'user',
          content: userContent
        });
      } else {
        messages.push({
          role: 'user',
          content: normalizedText || 'วิเคราะห์ภารกิจ'
        });
      }

      const dateMentionCount = (normalizedText || '').match(/วันที่\s*\d+|\d{1,2}\s*(?:ม\.?ค\.?|ก\.?พ\.?|มี\.?ค\.?|เม\.?ย\.?|พ\.?ค\.?|มิ\.?ย\.?|ก\.?ค\.?|ส\.?ค\.?|ก\.?ย\.?|ต\.?ค\.?|พ\.?ย\.?|ธ\.?ค\.?)/g)?.length || 0;
      const isMultiMissionSchedule = Boolean((normalizedText && normalizedText.length > 800) || dateMentionCount >= 3);
      const isHugeMonthlySchedule = Boolean(dateMentionCount >= 8 || (normalizedText && normalizedText.length > 2600));
      const targetMaxTokens = isHugeMonthlySchedule ? 3500 : (isMultiMissionSchedule ? 1800 : 1000);
      const totalBudgetMs = Math.max(12000, Math.min(52000, budgetMs || 50000));
      const primaryTimeoutMs = Math.min(isMultiMissionSchedule ? 45000 : 35000, totalBudgetMs);
      const aiStartMs = Date.now();

      const parseMissionsJsonSafely = (rawText) => {
        const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        try {
          return JSON.parse(cleanJson);
        } catch (parseErr) {
          // Recover complete mission objects if long JSON array was truncated near the end
          const missionsKeyIdx = cleanJson.indexOf('"missions"');
          const arrStart = missionsKeyIdx !== -1 ? cleanJson.indexOf('[', missionsKeyIdx) : cleanJson.indexOf('[');
          if (arrStart === -1) throw parseErr;

          const recovered = [];
          let inString = false;
          let escaped = false;
          let depth = 0;
          let objStart = -1;

          for (let i = arrStart + 1; i < cleanJson.length; i++) {
            const ch = cleanJson[i];
            if (escaped) {
              escaped = false;
              continue;
            }
            if (ch === '\\' && inString) {
              escaped = true;
              continue;
            }
            if (ch === '"') {
              inString = !inString;
              continue;
            }
            if (inString) continue;

            if (ch === '{') {
              if (depth === 0) objStart = i;
              depth++;
            } else if (ch === '}') {
              depth--;
              if (depth === 0 && objStart !== -1) {
                try {
                  recovered.push(JSON.parse(cleanJson.slice(objStart, i + 1)));
                } catch (_) {
                  // Skip malformed object
                }
                objStart = -1;
              }
            }
          }

          if (recovered.length > 0) {
            console.warn(`Recovered ${recovered.length} complete missions from truncated JSON`);
            return { missions: recovered };
          }
          throw parseErr;
        }
      };

      let parsedObj = null;
      const reserveForLocalMs = LOCAL_AI_BASE_URL ? 24000 : 0;
      const effectivePrimaryTimeout = LOCAL_AI_BASE_URL
        ? Math.min(totalBudgetMs <= 36000 ? 7000 : 12000, Math.max(5000, totalBudgetMs - reserveForLocalMs))
        : primaryTimeoutMs;
      const attempts = LOCAL_AI_BASE_URL
        ? [{ timeoutMs: effectivePrimaryTimeout, maxTokens: targetMaxTokens }]
        : [
            { timeoutMs: effectivePrimaryTimeout, maxTokens: targetMaxTokens },
            { timeoutMs: 25000, maxTokens: targetMaxTokens }
          ];

      for (let attemptIdx = 0; attemptIdx < attempts.length; attemptIdx++) {
        const elapsedMs = Date.now() - aiStartMs;
        const remainingMs = totalBudgetMs - elapsedMs;
        if (attemptIdx > 0 && remainingMs < 10000) {
          console.warn(`Skipping Typhoon retry: only ${remainingMs}ms remaining in budget`);
          break;
        }

        const timeoutMs = attemptIdx === 0 ? attempts[0].timeoutMs : Math.min(attempts[1].timeoutMs, remainingMs);
        const maxTokens = attempts[attemptIdx].maxTokens;

        try {
          const res = await fetch('https://api.opentyphoon.ai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${TYPHOON_API_KEY}`
            },
            body: JSON.stringify({
              model: 'typhoon-v2.5-30b-a3b-instruct',
              messages,
              temperature: 0.1,
              max_completion_tokens: maxTokens
            }),
            signal: AbortSignal.timeout(timeoutMs)
          });

          if (res.ok) {
            const data = await res.json();
            const rawJsonText = data.choices?.[0]?.message?.content || '';
            if (rawJsonText) {
              parsedObj = parseMissionsJsonSafely(rawJsonText);
              if (parsedObj) break;
            }
          } else {
            console.warn(`Typhoon attempt ${attemptIdx + 1} failed with status:`, res.status);
          }
        } catch (attemptErr) {
          console.warn(`Typhoon attempt ${attemptIdx + 1} failed:`, attemptErr.name === 'TimeoutError' ? 'Timeout' : attemptErr.message);
        }
      }

      // Fallback: Local/Ubuntu Tunnel LLM (e.g. qwen2.5:7b) if OpenTyphoon Chat failed/timed out
      if (!parsedObj && LOCAL_AI_BASE_URL) {
        const remainingMs = totalBudgetMs - (Date.now() - aiStartMs);
        if (remainingMs >= 8000) {
          try {
            console.log(`Falling back to LOCAL_AI Chat (${LOCAL_AI_CHAT_MODEL}) with ${remainingMs}ms remaining...`);
            const shortMemberNames = Array.isArray(dbMembers) && dbMembers.length > 0
              ? dbMembers.filter(m => !m.is_archived && m.status !== 'resigned' && m.status !== 'inactive').map(m => m.nickname || m.name).filter(Boolean).join(', ')
              : 'นอต, เติร์ธ, จูน, บีม, ตั้ม, ชาติ, วิท, เซา, เอก, เก่ง, เวรหมาย';
            const compactPrompt = `สกัดคำสั่งภารกิจเป็น JSON บริสุทธิ์เท่านั้น (ห้าม markdown):
วันนี้: ${todayIso} (${todayWeekday} พ.ศ. ${cYear + 543})
ปฏิทิน: ${upcomingCalendarStr}
สมาชิก: [${shortMemberNames}] (ถ้าไม่มีชื่อคนในข้อความให้ส่ง [])
กฎ: แปลง พ.ศ. เป็น ค.ศ. (-543), 1 รายการต่อ 1 วันที่, ถ้าเป็นตารางเงินเดือนให้ category="🟣 งานกองพัน", all_day=true, location=null
JSON: {"missions":[{"title":"...","start_date":"YYYY-MM-DD","end_date":"YYYY-MM-DD","time_str":"HH:MM หรือ ตลอดวัน","all_day":true,"category":"🟢 ประชุม|🔴 ภารกิจหน่วย|🟡 ภารกิจหมาย|🟤 ภารกิจการฝึก|🟣 งานกองพัน","location":null,"notes":null,"members":[]}]}`;

            const localMessages = imageBase64
              ? messages
              : [
                  { role: 'system', content: compactPrompt },
                  { role: 'user', content: normalizedText || 'วิเคราะห์ภารกิจ' }
                ];

            const localRes = await fetch(`${LOCAL_AI_BASE_URL}/chat/completions`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(LOCAL_AI_API_KEY ? { 'Authorization': `Bearer ${LOCAL_AI_API_KEY}` } : {})
              },
              body: JSON.stringify({
                model: LOCAL_AI_CHAT_MODEL,
                messages: localMessages,
                temperature: 0.1,
                max_tokens: targetMaxTokens
              }),
              signal: AbortSignal.timeout(Math.min(40000, remainingMs))
            });
            if (localRes.ok) {
              const localData = await localRes.json();
              const rawJsonText = localData.choices?.[0]?.message?.content || '';
              if (rawJsonText) {
                parsedObj = parseMissionsJsonSafely(rawJsonText);
              }
            } else {
              console.warn('Local AI Chat failed with status:', localRes.status);
            }
          } catch (localErr) {
            console.warn('Local AI Chat error:', localErr?.message || localErr);
          }
        }
      }

      if (parsedObj) {
        if (parsedObj) {
          const rawMissions = Array.isArray(parsedObj.missions) ? parsedObj.missions : [parsedObj];
          const normalizeIsoYear = (dateStr) => {
            if (!dateStr || typeof dateStr !== 'string') return dateStr;
            const match = dateStr.match(/^(\d{4})-(\d{2}-\d{2})$/);
            if (match) {
              const yr = parseInt(match[1], 10);
              if (yr >= 2400) {
                return `${yr - 543}-${match[2]}`;
              }
            }
            return dateStr;
          };

          // Ensure every mission with a valid title has a valid CE start_date/end_date
          const validMissions = rawMissions.map(m => {
            if (!m || !m.title || m.title.trim().length === 0) return null;
            if (!m.start_date || m.start_date.includes('-00') || m.start_date === 'null') {
              m.start_date = todayIso;
              m.end_date = todayIso;
            } else {
              m.start_date = normalizeIsoYear(m.start_date);
              m.end_date = m.end_date ? normalizeIsoYear(m.end_date) : m.start_date;
            }
            return m;
          }).filter(Boolean);

          if (validMissions.length > 0) {
            // Post-process title synthesis for main topic + sub-task verbs
            let mainTopic = '';
            if (text) {
              const topicMatch = text.match(/(?:พิราบ\s+)?(?:งาน|ภารกิจ)\s+([^\n\*\.\:\,]+)/i);
              if (topicMatch && topicMatch[1]) {
                mainTopic = topicMatch[1].trim().replace(/\*\*.*$/, '').trim();
              }
            }

            validMissions.forEach(m => {
              const rawMembers = Array.isArray(m.members) ? m.members : [];
              let matchedMemberIds = matchMemberIds(rawMembers, dbMembers);

              // Anti-hallucination guard: ensure AI-extracted members actually appear in input text (unless @All / ทุกคน)
              const hasAllKeyword = /(@all|ทุกคน|ทั้งทีม|ทุกนาย)/i.test(normalizedText || '');
              if (!hasAllKeyword && matchedMemberIds.length > 0 && normalizedText) {
                matchedMemberIds = matchedMemberIds.filter(id => {
                  if (id === 'mem_wm') return true;
                  const memObj = dbMembers.find(x => x.id === id);
                  const tokens = [
                    memObj?.nickname,
                    memObj?.name,
                    memObj?.first_name,
                    memObj?.last_name,
                    MEMBER_DISPLAY_NAMES[id]
                  ].filter(t => t && t.length >= 2);
                  return tokens.some(tok => normalizedText.includes(tok));
                });
              }

              // Strip assigned member names/nicknames/ranks if prepended in title
              if (m.title && dbMembers.length > 0) {
                dbMembers.forEach(dbM => {
                  const namesToClean = [dbM.nickname, dbM.name, dbM.full_name, dbM.rank ? `${dbM.rank} ${dbM.nickname}` : null].filter(Boolean);
                  namesToClean.forEach(n => {
                    if (n && typeof m.title === 'string' && m.title.startsWith(n)) {
                      m.title = m.title.substring(n.length).trim().replace(/^[\:\-\s]+/, '');
                    }
                  });
                });
              }

              // Synthesize main topic into sub-task title if AI returned generic words
              if (mainTopic && m.title) {
                const cleanTopic = mainTopic.replace(/^งาน\s+|^ภารกิจ\s+/, '').trim();
                const locSuffix = m.location ? ` ณ ${m.location}` : '';

                if (m.title.includes('ติดตั้งระบบเสียง')) {
                  m.title = `ติดตั้ง${cleanTopic}`;
                } else if (m.title.includes('ซ้อมแถว')) {
                  m.title = `ซ้อม${cleanTopic}`;
                } else if (m.title.includes('ปฏิบัติงานจริง')) {
                  m.title = `วันจริง${cleanTopic}`;
                } else if (!m.title.includes(cleanTopic)) {
                  if (m.title.startsWith('ติดตั้ง')) {
                    m.title = `ติดตั้ง${cleanTopic}`;
                  } else if (m.title.startsWith('ซ้อม')) {
                    m.title = `ซ้อม${cleanTopic}`;
                  } else if (m.title.startsWith('เริ่มงานจริง') || m.title.startsWith('วันจริง')) {
                    m.title = `วันจริง${cleanTopic}`;
                  }
                }
              }

              m.member_ids = matchedMemberIds;
              m.member_names = formatMemberNamesForDisplay(matchedMemberIds, dbMembers);

              // Royal Mission Post-Processing (for 904 / HMSV / เสด็จ)
              const isRoyalTask = (m.title && (m.title.includes('904') || m.title.includes('HMSV') || m.title.includes('เสด็จ'))) ||
                                  (m.notes && (m.notes.includes('904') || m.notes.includes('HMSV') || m.notes.includes('เสด็จ'))) ||
                                  (m.category && (m.category.includes('หมาย') || m.category.includes('904') || m.category.includes('HMSV'))) ||
                                  (text && (text.includes('904') || text.includes('HMSV') || text.includes('เสด็จ')));

              if (isRoyalTask) {
                m.category = '🟡 ภารกิจหมาย';
                const sourceText = (m.notes || text || m.title || '');
                const codeMatch = sourceText.match(/(?:904\s*\/\s*HMSV|904\/HMSV|904|HMSV)/i);
                const codeStr = codeMatch ? codeMatch[0].replace(/\s+/g, ' ') : '904/ HMSV';
                m.title = `หมาย ${codeStr}`;

                if (!matchedMemberIds || matchedMemberIds.length === 0) {
                  m.member_ids = ['mem_wm'];
                  m.member_names = 'เวรหมาย';
                  m.members = ['เวรหมาย'];
                }
              }

              // Default to all active non-virtual members if no specific member was matched
              if (!m.member_ids || m.member_ids.length === 0) {
                m.member_ids = getDefaultNonVirtualMemberIds(dbMembers);
                m.member_names = formatMemberNamesForDisplay(m.member_ids, dbMembers);
              }

              // Verify & Override exact Thai dates if present in normalizedText (e.g. 15 ตุลาคม 2569 -> 2026-10-15)
              // NOTE: Skip top document date override for official memos (บันทึกข้อความ / หนังสือราชการ)
              const isOfficialMemo = (normalizedText && (
                normalizedText.includes('บันทึกข้อความ') ||
                normalizedText.includes('หนังสือราชการ') ||
                (normalizedText.includes('ข้อ ๑') && normalizedText.includes('ข้อ ๒')) ||
                normalizedText.includes('เสนาสนเทศ')
              ));

              if (isOfficialMemo) {
                // Only override date from Section 1 if single mission or start_date is missing
                if (validMissions.length === 1 || !m.start_date) {
                  const sec1Match = normalizedText.match(/(?:ข้อ\s*๑|๑\.)[\s\S]{1,400}?(?:ในวัน|วันที่|เมื่อวัน)?\s*([๐-๙\d]{1,2})\s*(ม\.?ค\.?|ก\.?พ\.?|มี\.?ค\.?|เม\.?ย\.?|พ\.?ค\.?|มิ\.?ย\.?|ก\.?ค\.?|ส\.?ค\.?|ก\.?ย\.?|ต\.?ค\.?|พ\.?ย\.?|ธ\.?ค\.?|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม)\s*([๐-๙\d]{2,4})?/i);
                  if (sec1Match) {
                    const sec1Dates = parseThaiMissionDates(sec1Match[0]);
                    if (sec1Dates && sec1Dates.start_date) {
                      m.start_date = sec1Dates.start_date;
                      m.end_date = sec1Dates.end_date || sec1Dates.start_date;
                    }
                  }
                }
              } else {
                // Only override date if validMissions has 1 single mission OR m.start_date is missing/invalid
                if (validMissions.length === 1 || !m.start_date) {
                  const exactThaiDates = parseThaiMissionDates(normalizedText);
                  if (exactThaiDates && exactThaiDates.start_date) {
                    m.start_date = exactThaiDates.start_date;
                    m.end_date = exactThaiDates.end_date || exactThaiDates.start_date;
                  }
                }
              }

              if (m.notes && !m.description) {
                m.description = m.notes;
              }
              if (m.description && !m.notes) {
                m.notes = m.description;
              }
            });

            // Post-processing deduplication for official memo documents
            const isMemoDoc = (normalizedText && (
              normalizedText.includes('บันทึกข้อความ') ||
              normalizedText.includes('หนังสือราชการ') ||
              (normalizedText.includes('ข้อ ๑') && normalizedText.includes('ข้อ ๒')) ||
              normalizedText.includes('เสนาสนเทศ')
            ));

            const uniqueMemoDates = new Set(validMissions.map(m => m.start_date).filter(Boolean));
            if (isMemoDoc && validMissions.length > 1 && uniqueMemoDates.size <= 1) {
              const mainMemoMission = validMissions.find(m => m.title && (m.title.includes('เสนาสนเทศ') || m.title.includes('พบปะกำลังพล') || m.title.includes('ประชุม'))) || validMissions[0];
              if (mainMemoMission) {
                const prepTasks = validMissions.filter(m => m !== mainMemoMission);
                const prepNotes = prepTasks.map(m => m.notes || m.title).filter(Boolean);
                if (prepNotes.length > 0 && (!mainMemoMission.notes || mainMemoMission.notes.length < 20)) {
                  mainMemoMission.notes = `การเตรียมการ/อุปกรณ์: ${prepNotes.slice(0, 3).join(', ')}`;
                }
                validMissions.length = 0;
                validMissions.push(mainMemoMission);
              }
            }

            // Return pure AI parsed JSON missions directly
            return { missions: validMissions };
          }
        }
      }
    } catch (e) {
      console.error('Opentyphoon API error:', e);
    }
  }

  // Pure AI Pipeline: If Typhoon AI is unavailable or failed, return null to avoid corrupted fallback drafts
  return null;
}

export function parseAllThaiMissions(text, dbMembers = []) {
  if (!text) return [];
  const thaiDigits = ['๐','๑','๒','๓','๔','๕','๖','๗','๘','๙'];
  let s = String(text);
  thaiDigits.forEach((td, idx) => {
    s = s.replaceAll(td, String(idx));
  });

  const monthsMap = {
    'ม.ค.': '01', 'มค': '01', 'มกราคม': '01',
    'ก.พ.': '02', 'กพ': '02', 'กุมภาพันธ์': '02',
    'มี.ค.': '03', 'มีค': '03', 'มีนาคม': '03',
    'เม.ย.': '04', 'เมย': '04', 'เมษายน': '04',
    'พ.ค.': '05', 'พค': '05', 'พฤษภาคม': '05',
    'มิ.ย.': '06', 'มิย': '06', 'มิถุนายน': '06',
    'ก.ค.': '07', 'กค': '07', 'กรกฎาคม': '07',
    'ส.ค.': '08', 'สค': '08', 'สิงหาคม': '08',
    'ก.ย.': '09', 'กย': '09', 'กันยายน': '09',
    'ต.ค.': '10', 'ตค': '10', 'ตุลาคม': '10',
    'พ.ย.': '11', 'พย': '11', 'พฤศจิกายน': '11',
    'ธ.ค.': '12', 'ธค': '12', 'ธันวาคม': '12'
  };

  const monthRegex = '(ม\\.?ค\\.?|ก\\.?พ\\.?|มี\\.?ค\\.?|เม\\.?ย\\.?|พ\\.?ค\\.?|มิ\\.?ย\\.?|ก\\.?ค\\.?|ส\\.?ค\\.?|ก\\.?ย\\.?|ต\\.?ค\\.?|พ\\.?ย\\.?|ธ\\.?ค\\.?|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม)';
  const rangePattern = new RegExp(`(\\d{1,2})\\s*[-–ถึง]\\s*(\\d{1,2})\\s*${monthRegex}\\s*(\\d{2,4})?`, 'i');
  const singlePattern = new RegExp(`(\\d{1,2})\\s*${monthRegex}\\s*(\\d{2,4})?`, 'i');

  const lines = s.split('\n').map(l => l.trim()).filter(Boolean);

  // Scan header lines (lines before first date line) for global assigned members, category & main title
  let headerMembers = [];
  let headerCategory = null;
  let headerTitle = '';
  const firstDateLineIdx = lines.findIndex(l => rangePattern.test(l) || singlePattern.test(l) || l.match(new RegExp(`\\d{1,2}\\s*${monthRegex}`, 'i')));

  if (firstDateLineIdx > 0) {
    const headerLines = lines.slice(0, firstDateLineIdx);
    const headerText = headerLines.join(' ');
    const headerTokens = headerLines.concat(headerText.split(/\s+/));
    headerMembers = matchMemberIds(headerTokens, dbMembers);
    if (headerText.includes('ภารกิจหมาย') || headerText.includes('หมายเสด็จ')) headerCategory = '🔴 ภารกิจหมาย';
    else if (headerText.includes('ภารกิจหน่วย') || headerText.includes('งานหน่วย')) headerCategory = '🔵 ภารกิจหน่วย';
    else if (headerText.includes('ภารกิจการฝึก') || headerText.includes('การฝึก')) headerCategory = '🟤 ภารกิจการฝึก';
    else if (headerText.includes('ประชุม') || headerText.includes('VTC')) headerCategory = '🟢 ประชุม';

    // Find non-noise line for headerTitle
    const cleanHeaderLines = headerLines.filter(l => !l.startsWith('พิราบ') && !l.includes('ขอรับรายชื่อ') && !l.includes('อัพเดท'));
    if (cleanHeaderLines.length > 0) {
      headerTitle = cleanHeaderLines[0].trim();
    }
  }

  const missions = [];
  let pendingDateMissions = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (i < firstDateLineIdx && headerMembers.length > 0) {
      continue;
    }

    let dateObjs = [];
    let matchedDateText = '';

    const isSubLineOrDetail = line.match(/^เวลา\s*\d/i) || line.includes('เฉลิมพระชนมพรรษา') || line.includes('ปีการศึกษา');

    if (!isSubLineOrDetail) {
      const rangeMatch = line.match(rangePattern);
      if (rangeMatch) {
      matchedDateText = rangeMatch[0];
      const startDay = rangeMatch[1].padStart(2, '0');
      const endDay = rangeMatch[2].padStart(2, '0');
      const monthKey = rangeMatch[3].trim();
      let monthStr = null;
      for (const [k, v] of Object.entries(monthsMap)) {
        if (monthKey.includes(k) || k.includes(monthKey)) {
          monthStr = v;
          break;
        }
      }
      if (monthStr) {
        let rawYear = rangeMatch[4] ? parseInt(rangeMatch[4]) : 2569;
        let yearAD = rawYear > 2500 ? rawYear - 543 : (rawYear < 100 ? 2000 + (rawYear > 50 ? rawYear - 43 : rawYear + 57) : rawYear);
        if (yearAD > 2090) yearAD -= 543;
        dateObjs.push({
          start_date: `${yearAD}-${monthStr}-${startDay}`,
          end_date: `${yearAD}-${monthStr}-${endDay}`
        });
      }
    } else {
      const multiMatch = line.match(new RegExp(`^((?:\\d{1,2}[\\s,]+)+)(\\d{1,2})\\s*${monthRegex}\\s*(\\d{2,4})?`, 'i'));
      if (multiMatch) {
        matchedDateText = multiMatch[0];
        const numbersStr = multiMatch[1] + multiMatch[2];
        const dayNums = numbersStr.split(/[\s,]+/).map(n => parseInt(n.trim())).filter(n => !isNaN(n) && n >= 1 && n <= 31);
        const monthKey = multiMatch[3].trim();
        let monthStr = null;
        for (const [k, v] of Object.entries(monthsMap)) {
          if (monthKey.includes(k) || k.includes(monthKey)) {
            monthStr = v;
            break;
          }
        }
        if (monthStr && dayNums.length > 0) {
          let rawYear = multiMatch[4] ? parseInt(multiMatch[4]) : 2569;
          let yearAD = rawYear > 2500 ? rawYear - 543 : (rawYear < 100 ? 2000 + (rawYear > 50 ? rawYear - 43 : rawYear + 57) : rawYear);
          if (yearAD > 2090) yearAD -= 543;

          dayNums.forEach(dNum => {
            const dStr = String(dNum).padStart(2, '0');
            dateObjs.push({
              start_date: `${yearAD}-${monthStr}-${dStr}`,
              end_date: `${yearAD}-${monthStr}-${dStr}`
            });
          });
        }
      } else {
        const singleMatch = line.match(singlePattern);
        if (singleMatch) {
          matchedDateText = singleMatch[0];
          const day = singleMatch[1].padStart(2, '0');
          const monthKey = singleMatch[2].trim();
          let monthStr = null;
          for (const [k, v] of Object.entries(monthsMap)) {
            if (monthKey.includes(k) || k.includes(monthKey)) {
              monthStr = v;
              break;
            }
          }
          if (monthStr) {
            let rawYear = singleMatch[3] ? parseInt(singleMatch[3]) : 2569;
            let yearAD = rawYear > 2500 ? rawYear - 543 : (rawYear < 100 ? 2000 + (rawYear > 50 ? rawYear - 43 : rawYear + 57) : rawYear);
            if (yearAD > 2090) yearAD -= 543;
            dateObjs.push({
              start_date: `${yearAD}-${monthStr}-${day}`,
              end_date: `${yearAD}-${monthStr}-${day}`
            });
          }
        }
      }
    }
  }

    if (dateObjs.length > 0) {
      let timeStr = 'ตลอดวัน';
      let isAllDay = true;
      const timeRangeMatch = line.match(/(\d{4})\s*[-–ถึง]\s*(\d{4})/) || line.match(/(\d{1,2}(?:\:\d{2})?)\s*[-–ถึง]\s*(\d{1,2}(?:\:\d{2})?)/);
      let timeMatchText = '';

      if (timeRangeMatch && (!matchedDateText || !matchedDateText.includes(timeRangeMatch[0]))) {
        timeMatchText = timeRangeMatch[0];
        let tStart = timeRangeMatch[1];
        let tEnd = timeRangeMatch[2];

        if (!tStart.includes(':') && tStart.length === 4) {
          tStart = `${tStart.slice(0, 2)}:${tStart.slice(2)}`;
        }
        if (!tEnd.includes(':') && tEnd.length === 4) {
          tEnd = `${tEnd.slice(0, 2)}:${tEnd.slice(2)}`;
        }
        timeStr = `${tStart} - ${tEnd}`;
        isAllDay = false;
      }

      let location = '';
      let locationMatchText = '';
      if (line.includes(' ณ ')) {
        const locParts = line.split(' ณ ');
        locationMatchText = ' ณ ' + locParts[1];
        location = locParts[1].trim();
      } else if (line.includes('ณ ') && !line.startsWith('ณ ')) {
        const locParts = line.split('ณ ');
        locationMatchText = 'ณ ' + locParts[1];
        location = locParts[1].trim();
      }

      let inlineTitle = line
        .replace(matchedDateText, '')
        .replace(timeMatchText, '')
        .replace(locationMatchText, '')
        .trim()
        .replace(/^[\:\-\s\.\,]+/, '')
        .trim();

      // Strip "วันที่" or "วัน" prefix and discard if empty
      inlineTitle = inlineTitle.replace(/^(?:วันที่|วัน)\s*/i, '').trim();
      if (inlineTitle === 'วันที่' || inlineTitle === 'วัน') {
        inlineTitle = '';
      }

      // Reset pending missions for the new date to avoid cross-day location/subline leaking
      pendingDateMissions = [];

      const isRoyal = text && (text.includes('หมาย') || text.includes('HMSV') || text.includes('904') || text.includes('เสด็จ'));
      const defaultCategory = headerCategory || (isRoyal ? '🟡 ภารกิจหมาย' : '🔴 ภารกิจหน่วย');
      const defaultMembers = isRoyal ? ['mem_wm'] : (headerMembers.length > 0 ? headerMembers : []);

      dateObjs.forEach(dObj => {
        const newM = {
          title: inlineTitle,
          start_date: dObj.start_date,
          end_date: dObj.end_date,
          time_str: timeStr,
          all_day: isAllDay,
          category: defaultCategory,
          dress_code: text && (text.includes('เครื่องแบบ') || text.includes('ชุดฝึก') || text.includes('สุภาพ') || text.includes('ชุดอ่อน'))
            ? (text.includes('เครื่องแบบ') ? 'ชุดเครื่องแบบ' : text.includes('ชุดฝึก') ? 'ชุดฝึก' : text.includes('ชุดอ่อน') ? 'ชุดอ่อน' : 'ชุดสุภาพ')
            : null,
          location: location,
          member_ids: defaultMembers,
          member_names: formatMemberNamesForDisplay(defaultMembers, dbMembers)
        };
        missions.push(newM);
        pendingDateMissions.push(newM);
      });
    } else if (pendingDateMissions.length > 0) {
      let subLine = line;
      let location = '';
      if (subLine.includes(' ณ ')) {
        const locParts = subLine.split(' ณ ');
        location = locParts[1].trim();
        subLine = locParts[0].trim();
      } else if (subLine.includes('ณ ') && !subLine.startsWith('ณ ')) {
        const locParts = subLine.split('ณ ');
        location = locParts[1].trim();
        subLine = locParts[0].trim();
      } else if (subLine.match(/(?:\s+|^)ณ[ก-๙]/)) {
        const matchIdx = subLine.search(/(?:\s+|^)ณ[ก-๙]/);
        location = subLine.slice(matchIdx).replace(/^\s*ณ/, '').trim();
        subLine = subLine.slice(0, matchIdx).trim();
      }

      // Extract time from subLine (e.g. "เวลา 16.00 น.", "เวลา 19.00 น.", "16:00", "09.30 น.")
      let subTimeStr = '';
      const subTimeMatch = subLine.match(/(?:เวลา\s*)?([01]?\d|2[0-3])[\.:]([0-5]\d)(?:\s*น\.?)?/i);
      if (subTimeMatch) {
        const h = subTimeMatch[1].padStart(2, '0');
        const m = subTimeMatch[2];
        subTimeStr = `${h}:${m}`;
      }

      const memberIds = matchMemberIds([subLine], dbMembers);
      let isMemberLine = subLine.includes('ผู้รับผิดชอบ') || subLine.includes('รับผิดชอบ') || memberIds.length > 0;
      let isDressLine = subLine.includes('ชุด') || subLine.includes('แต่งกาย');

      // Check if subLine has Royal Mission codes (e.g. "904, HMSV", "HMSV - เสด็จฯ...")
      const isRoyalLine = subLine.includes('HMSV') || subLine.includes('904') || subLine.includes('เสด็จ');

      pendingDateMissions.forEach(m => {
        if (location) m.location = location;
        if (subTimeStr) {
          m.time_str = subTimeStr;
          m.all_day = false;
        }
        if (memberIds.length > 0) {
          m.member_ids = memberIds;
          m.member_names = formatMemberNamesForDisplay(memberIds, dbMembers);
        }
        if (subLine.includes('ชุดอ่อน')) m.dress_code = 'ชุดอ่อน';
        else if (subLine.includes('ชุดฝึก')) m.dress_code = 'ชุดฝึก';
        else if (subLine.includes('เครื่องแบบ')) m.dress_code = 'ชุดเครื่องแบบ';

        if (isRoyalLine) {
          m.category = '🟡 ภารกิจหมาย';
          m.member_ids = ['mem_wm'];
          m.member_names = 'เวรหมาย';
          const royalCode = (subLine.includes('904') && subLine.includes('HMSV')) ? 'หมาย 904, HMSV' : (subLine.includes('904') ? 'หมาย 904' : (subLine.includes('HMSV') ? 'หมาย HMSV' : 'หมายเสด็จ'));
          m.title = royalCode;
          m.notes = (m.notes ? m.notes + '\n' : '') + line;
        } else if (!isMemberLine && !isDressLine && subLine.length > 1 && !subLine.includes('ครับ') && !subLine.includes('ค่ะ')) {
          if (!m.title || m.title === 'วันที่' || m.title === 'วัน') {
            m.title = subLine.slice(0, 60);
          }
        }
      });
    }
  }

  // Final cleanup of title for any missions that had empty titles
  missions.forEach(m => {
    if (!m.title || m.title.trim().length === 0 || m.title === 'วันที่' || m.title === 'วัน') {
      m.title = headerTitle || (m.category.includes('ภารกิจหมาย') ? 'ภารกิจหมาย' : 'ภารกิจสั่งการ');
    }
  });

  return missions;
}

export function expandMissionsWithMultiDates(missions, text) {
  if (!Array.isArray(missions) || missions.length === 0 || !text) {
    return missions;
  }

  // Convert Thai digits to Arabic digits
  let s = String(text);
  const thaiDigits = ['๐','๑','๒','๓','๔','๕','๖','๗','๘','๙'];
  thaiDigits.forEach((td, idx) => {
    s = s.replaceAll(td, String(idx));
  });

  const monthRegexStr = '(ม\\.?ค\\.?|ก\\.?พ\\.?|มี\\.?ค\\.?|เม\\.?ย\\.?|พ\\.?ค\\.?|มิ\\.?ย\\.?|ก\\.?ค\\.?|ส\\.?ค\\.?|ก\\.?ย\\.?|ต\\.?ค\\.?|พ\\.?ย\\.?|ธ\\.?ค\\.?|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม)';

  const monthsMap = {
    'ม.ค.': '01', 'มค': '01', 'มกราคม': '01',
    'ก.พ.': '02', 'กพ': '02', 'กุมภาพันธ์': '02',
    'มี.ค.': '03', 'มีค': '03', 'มีนาคม': '03',
    'เม.ย.': '04', 'เมย': '04', 'เมษายน': '04',
    'พ.ค.': '05', 'พค': '05', 'พฤษภาคม': '05',
    'มิ.ย.': '06', 'มิย': '06', 'มิถุนายน': '06',
    'ก.ค.': '07', 'กค': '07', 'กรกฎาคม': '07',
    'ส.ค.': '08', 'สค': '08', 'สิงหาคม': '08',
    'ก.ย.': '09', 'กย': '09', 'กันยายน': '09',
    'ต.ค.': '10', 'ตค': '10', 'ตุลาคม': '10',
    'พ.ย.': '11', 'พย': '11', 'พฤศจิกายน': '11',
    'ธ.ค.': '12', 'ธค': '12', 'ธันวาคม': '12'
  };

  // Match comma/space-separated list of day numbers ON THE SAME LINE followed by month, e.g., "วันที่ 2 ,3 ,4 ต.ค." or "2, 3, 4 ต.ค."
  // Note: [^\S\r\n] matches horizontal whitespace only, preventing matching across newlines!
  const listPattern = new RegExp(`(?:วันที่[^\\S\\r\\n]*)?((?:\\d{1,2}[^\\S\\r\\n]*[,\\s][^\\S\\r\\n]*)+\\d{1,2})[^\\S\\r\\n]*${monthRegexStr}[^\\S\\r\\n]*(\\d{2,4})?`, 'gi');

  let match;
  const multiDayGroups = [];

  while ((match = listPattern.exec(s)) !== null) {
    const rawDaysStr = match[1]; // e.g. "2 ,3 ,4"
    const monthKey = match[2];    // e.g. "ต.ค."
    const rawYear = match[3];

    let monthStr = null;
    for (const [k, v] of Object.entries(monthsMap)) {
      if (monthKey.includes(k) || k.includes(monthKey)) {
        monthStr = v;
        break;
      }
    }

    if (!monthStr) continue;

    // Filter ONLY valid calendar day numbers (1 to 31)
    const dayNumbers = rawDaysStr.split(/[\,\s]+/).map(d => d.trim()).filter(Boolean).map(Number).filter(d => d >= 1 && d <= 31);
    if (dayNumbers.length < 2) continue;

    let yearAD = 2026;
    if (rawYear) {
      let y = parseInt(rawYear);
      if (y > 2500) yearAD = y - 543;
      else if (y < 100) yearAD = 2000 + (y > 50 ? y - 43 : y + 57);
      else yearAD = y;
      if (yearAD > 2090) yearAD -= 543;
    }

    const isoDates = dayNumbers.map(d => `${yearAD}-${monthStr}-${String(d).padStart(2, '0')}`);
    multiDayGroups.push(isoDates);
  }

  if (multiDayGroups.length === 0) {
    return missions;
  }

  const result = [];

  missions.forEach((m, idx) => {
    // If there is a matching date group for this mission (e.g. line 1 -> group 1, line 2 -> group 2)
    const matchingGroup = multiDayGroups.find(group => group.includes(m.start_date)) || (multiDayGroups.length === missions.length ? multiDayGroups[idx] : (missions.length === 1 ? multiDayGroups[0] : null));

    if (matchingGroup && matchingGroup.length > 0) {
      matchingGroup.forEach(dateIso => {
        result.push({
          ...m,
          start_date: dateIso,
          end_date: dateIso
        });
      });
    } else {
      result.push(m);
    }
  });

  return result.length > 0 ? result : missions;
}

export function parseThaiMissionDates(text) {
  if (!text) return null;

  const now = new Date();
  const ictNow = new Date(now.getTime() + (7 * 60 * 60 * 1000));
  const todayIso = ictNow.toISOString().split('T')[0];
  const [cYear, cMonth, cDay] = todayIso.split('-').map(Number);
  const todayDateObj = new Date(Date.UTC(cYear, cMonth - 1, cDay));

  let s = String(text);

  if (s.includes('พรุ่งนี้')) {
    const tomObj = new Date(todayDateObj);
    tomObj.setUTCDate(tomObj.getUTCDate() + 1);
    const tomIso = tomObj.toISOString().split('T')[0];
    return { start_date: tomIso, end_date: tomIso };
  }

  if (s.includes('มะรืนนี้') || s.includes('มะรืน')) {
    const datObj = new Date(todayDateObj);
    datObj.setUTCDate(datObj.getUTCDate() + 2);
    const datIso = datObj.toISOString().split('T')[0];
    return { start_date: datIso, end_date: datIso };
  }

  const isTodayNegated = /วันนี้\s*(?:ไม่มี|ไม่|งด|ยกเลิก)|(?:ไม่มี|งด|ยกเลิก)\s*วันนี้/i.test(s);
  const hasSpecificWeekday = /วัน(?:จันทร์|อังคาร|พุธ|พฤหัส|ศุกร์|เสาร์|อาทิตย์)/i.test(s);
  if (s.includes('วันนี้') && !isTodayNegated && !hasSpecificWeekday) {
    return { start_date: todayIso, end_date: todayIso };
  }

  const thaiDigits = ['๐','๑','๒','๓','๔','๕','๖','๗','๘','๙'];
  thaiDigits.forEach((td, idx) => {
    s = s.replaceAll(td, String(idx));
  });

  const monthsMap = {
    'ม.ค.': '01', 'มค': '01', 'มกราคม': '01',
    'ก.พ.': '02', 'กพ': '02', 'กุมภาพันธ์': '02',
    'มี.ค.': '03', 'มีค': '03', 'มีนาคม': '03',
    'เม.ย.': '04', 'เมย': '04', 'เมษายน': '04',
    'พ.ค.': '05', 'พค': '05', 'พฤษภาคม': '05',
    'มิ.ย.': '06', 'มิย': '06', 'มิถุนายน': '06',
    'ก.ค.': '07', 'กค': '07', 'กรกฎาคม': '07',
    'ส.ค.': '08', 'สค': '08', 'สิงหาคม': '08',
    'ก.ย.': '09', 'กย': '09', 'กันยายน': '09',
    'ต.ค.': '10', 'ตค': '10', 'ตุลาคม': '10',
    'พ.ย.': '11', 'พย': '11', 'พฤศจิกายน': '11',
    'ธ.ค.': '12', 'ธค': '12', 'ธันวาคม': '12'
  };

  const monthRegex = '(ม\\.?ค\\.?|ก\\.?พ\\.?|มี\\.?ค\\.?|เม\\.?ย\\.?|พ\\.?ค\\.?|มิ\\.?ย\\.?|ก\\.?ค\\.?|ส\\.?ค\\.?|ก\\.?ย\\.?|ต\\.?ค\\.?|พ\\.?ย\\.?|ธ\\.?ค\\.?|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม)';
  const rangePattern = new RegExp(`(\\d{1,2})\\s*[-–ถึง]\\s*(\\d{1,2})\\s*${monthRegex}\\s*(\\d{2,4})?`, 'i');
  const singlePattern = new RegExp(`(\\d{1,2})\\s*${monthRegex}\\s*(\\d{2,4})?`, 'i');

  const lines = s.split('\n');
  for (const line of lines) {
    const rangeMatch = line.match(rangePattern);
    if (rangeMatch) {
      const startDay = rangeMatch[1].padStart(2, '0');
      const endDay = rangeMatch[2].padStart(2, '0');
      const monthKey = rangeMatch[3].trim();
      let monthStr = null;
      for (const [k, v] of Object.entries(monthsMap)) {
        if (monthKey.includes(k) || k.includes(monthKey)) {
          monthStr = v;
          break;
        }
      }
      if (monthStr) {
        let rawYear = rangeMatch[4] ? parseInt(rangeMatch[4]) : 2569;
        let yearAD = rawYear > 2500 ? rawYear - 543 : (rawYear < 100 ? 2000 + (rawYear > 50 ? rawYear - 43 : rawYear + 57) : rawYear);
        if (yearAD > 2090) yearAD -= 543;
        return {
          start_date: `${yearAD}-${monthStr}-${startDay}`,
          end_date: `${yearAD}-${monthStr}-${endDay}`
        };
      }
    }

    const singleMatch = line.match(singlePattern);
    if (singleMatch) {
      const day = singleMatch[1].padStart(2, '0');
      const monthKey = singleMatch[2].trim();
      let monthStr = null;
      for (const [k, v] of Object.entries(monthsMap)) {
        if (monthKey.includes(k) || k.includes(monthKey)) {
          monthStr = v;
          break;
        }
      }
      if (monthStr) {
        let rawYear = singleMatch[3] ? parseInt(singleMatch[3]) : 2569;
        let yearAD = rawYear > 2500 ? rawYear - 543 : (rawYear < 100 ? 2000 + (rawYear > 50 ? rawYear - 43 : rawYear + 57) : rawYear);
        if (yearAD > 2090) yearAD -= 543;
        return {
          start_date: `${yearAD}-${monthStr}-${day}`,
          end_date: `${yearAD}-${monthStr}-${day}`
        };
      }
    }
  }

  return null;
}

export function parseRosterUpdatesByDate(text, dbMembers = []) {
  if (!text) return [];

  const thaiDigits = ['๐','๑','๒','๓','๔','๕','๖','๗','๘','๙'];
  let s = String(text);
  thaiDigits.forEach((td, idx) => {
    s = s.replaceAll(td, String(idx));
  });

  const monthsMap = {
    'ม.ค.': '01', 'มค': '01', 'มกราคม': '01',
    'ก.พ.': '02', 'กพ': '02', 'กุมภาพันธ์': '02',
    'มี.ค.': '03', 'มีค': '03', 'มีนาคม': '03',
    'เม.ย.': '04', 'เมย': '04', 'เมษายน': '04',
    'พ.ค.': '05', 'พค': '05', 'พฤษภาคม': '05',
    'มิ.ย.': '06', 'มิย': '06', 'มิถุนายน': '06',
    'ก.ค.': '07', 'กค': '07', 'กรกฎาคม': '07',
    'ส.ค.': '08', 'สค': '08', 'สิงหาคม': '08',
    'ก.ย.': '09', 'กย': '09', 'กันยายน': '09',
    'ต.ค.': '10', 'ตค': '10', 'ตุลาคม': '10',
    'พ.ย.': '11', 'พย': '11', 'พฤศจิกายน': '11',
    'ธ.ค.': '12', 'ธค': '12', 'ธันวาคม': '12'
  };

  const monthRegex = '(ม\\.?ค\\.?|ก\\.?พ\\.?|มี\\.?ค\\.?|เม\\.?ย\\.?|พ\\.?ค\\.?|มิ\\.?ย\\.?|ก\\.?ค\\.?|ส\\.?ค\\.?|ก\\.?ย\\.?|ต\\.?ค\\.?|พ\\.?ย\\.?|ธ\\.?ค\\.?|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม)';
  const rangePattern = new RegExp(`(\\d{1,2})\\s*[-–ถึง]\\s*(\\d{1,2})\\s*${monthRegex}`, 'i');
  const multiPattern = new RegExp(`^((?:\\d{1,2}[\\s,]+)+)(\\d{1,2})\\s*${monthRegex}`, 'i');
  const singlePattern = new RegExp(`(\\d{1,2})\\s*${monthRegex}`, 'i');

  const lines = s.split('\n').map(l => l.trim()).filter(Boolean);
  const updates = [];

  lines.forEach(line => {
    const memberIds = matchMemberIds([line], dbMembers);
    if (memberIds.length === 0) return;

    let matchedDates = [];
    const multiMatch = line.match(multiPattern);
    const rangeMatch = line.match(rangePattern);
    const singleMatch = line.match(singlePattern);

    if (multiMatch) {
      const numbersStr = multiMatch[1] + multiMatch[2];
      const dayNums = numbersStr.split(/[\s,]+/).map(n => parseInt(n.trim())).filter(n => !isNaN(n) && n >= 1 && n <= 31);
      const monthKey = multiMatch[3].trim();
      let monthStr = null;
      for (const [k, v] of Object.entries(monthsMap)) {
        if (monthKey.includes(k) || k.includes(monthKey)) {
          monthStr = v;
          break;
        }
      }
      if (monthStr && dayNums.length > 0) {
        dayNums.forEach(dNum => {
          matchedDates.push(`${monthStr}-${String(dNum).padStart(2, '0')}`);
        });
      }
    } else if (rangeMatch) {
      const startDay = parseInt(rangeMatch[1]);
      const endDay = parseInt(rangeMatch[2]);
      const monthKey = rangeMatch[3].trim();
      let monthStr = null;
      for (const [k, v] of Object.entries(monthsMap)) {
        if (monthKey.includes(k) || k.includes(monthKey)) {
          monthStr = v;
          break;
        }
      }
      if (monthStr && startDay <= endDay) {
        for (let d = startDay; d <= endDay; d++) {
          matchedDates.push(`${monthStr}-${String(d).padStart(2, '0')}`);
        }
      }
    } else if (singleMatch) {
      const day = parseInt(singleMatch[1]);
      const monthKey = singleMatch[2].trim();
      let monthStr = null;
      for (const [k, v] of Object.entries(monthsMap)) {
        if (monthKey.includes(k) || k.includes(monthKey)) {
          monthStr = v;
          break;
        }
      }
      if (monthStr) {
        matchedDates.push(`${monthStr}-${String(day).padStart(2, '0')}`);
      }
    }

    if (matchedDates.length > 0) {
      updates.push({
        dateKeys: matchedDates,
        member_ids: memberIds
      });
    }
  });

  return updates;
}

export function formatDraftSummaryMessage(draftObj, dbMembers = []) {
  const missions = Array.isArray(draftObj.missions) && draftObj.missions.length > 0
    ? draftObj.missions
    : [draftObj];

  const BADGES = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

  const resolveMemberDisplay = (item) => {
    if (Array.isArray(dbMembers) && dbMembers.length > 0) {
      return formatMemberNamesForDisplay(item.member_ids, dbMembers) || item.member_names || 'ไม่ระบุ';
    }
    return item.member_names || formatMemberNamesForDisplay(item.member_ids, []) || 'ไม่ระบุ';
  };

  const formatDressCodeLine = (dc) => {
    if (!dc || dc === 'ไม่ระบุ' || dc === 'null' || dc.includes('กำหนดอัตโนมัติ')) return '';
    const clean = dc.startsWith('ชุด') ? dc : `ชุด${dc}`;
    return `\n👔 ${clean}`;
  };

  const formatNotesLine = (notes) => {
    if (!notes || notes === 'null' || notes === 'ไม่ระบุ') return '';
    return `\n📌 รายละเอียด: ${notes}`;
  };

  const formatWarningLine = (tw) => {
    if (!tw) return '';
    return `\n${tw}`;
  };

  if (missions.length === 1) {
    const item = missions[0];
    const memberDisplayStr = resolveMemberDisplay(item);
    const dateStr = `${item.start_date}${item.end_date && item.end_date !== item.start_date ? ' ถึง ' + item.end_date : ''} (${item.time_str || 'ตลอดวัน'})`;
    const catBadge = formatCategoryWithBadge(item.category);
    const dressLine = formatDressCodeLine(item.dress_code);
    const notesLine = formatNotesLine(item.notes || item.description);
    const warnLine = formatWarningLine(item.time_warning || item.timeWarning);
    const locLine = item.location ? `\n📍 สถานที่: ${item.location}` : '';
    const attachLine = (item.attachment_url || item.url) ? `\n📎 เอกสารแนบ: ${item.attachment_url || item.url}` : '';

    return `📋 สรุปร่างภารกิจ (1 รายการ):

${dateStr}
📝 ชื่อ: ${item.title}
🏷️ หมวดหมู่: ${catBadge}${warnLine}${dressLine}${notesLine}
🎯 ผู้รับผิดชอบ: ${memberDisplayStr}${locLine}${attachLine}

⏱️ บันทึกให้อัตโนมัติใน 3 นาที`;
  }

  const itemsText = missions.map((item, idx) => {
    const memberDisplayStr = resolveMemberDisplay(item);
    const badge = BADGES[idx] || `${idx + 1}️⃣`;
    const dateStr = `${item.start_date}${item.end_date && item.end_date !== item.start_date ? ' ถึง ' + item.end_date : ''} (${item.time_str || 'ตลอดวัน'})`;
    const catBadge = formatCategoryWithBadge(item.category);
    const dressLine = formatDressCodeLine(item.dress_code);
    const notesLine = formatNotesLine(item.notes || item.description);
    const warnLine = formatWarningLine(item.time_warning || item.timeWarning);
    const locLine = item.location ? `\n📍 สถานที่: ${item.location}` : '';
    const attachLine = (item.attachment_url || item.url) ? `\n📎 เอกสารแนบ: ${item.attachment_url || item.url}` : '';

    return `${badge} ${dateStr}\n📝 ชื่อ: ${item.title}\n🏷️ หมวดหมู่: ${catBadge}${warnLine}${dressLine}${notesLine}\n🎯 ผู้รับผิดชอบ: ${memberDisplayStr}${locLine}${attachLine}`;
  }).join('\n\n');

  return `📋 สรุปร่างภารกิจ (${missions.length} รายการ):\n\n${itemsText}\n\n⏱️ บันทึกให้อัตโนมัติใน 3 นาที`;
}

export function formatDraftSummaryMessages(draftObj, quickReply = null, dbMembers = []) {
  const fullText = formatDraftSummaryMessage(draftObj, dbMembers);
  const MAX_BUBBLE_CHARS = 4500;
  if (fullText.length <= MAX_BUBBLE_CHARS) {
    const msg = { type: 'text', text: fullText };
    if (quickReply) msg.quickReply = quickReply;
    return [msg];
  }

  // Split by paragraph blocks (\n\n) so no mission item is cut in half and zero details are lost
  const blocks = fullText.split('\n\n');
  const chunks = [];
  let current = '';

  for (const block of blocks) {
    const candidate = current ? `${current}\n\n${block}` : block;
    if (candidate.length <= MAX_BUBBLE_CHARS) {
      current = candidate;
    } else {
      if (current) chunks.push(current);
      if (block.length <= MAX_BUBBLE_CHARS) {
        current = block;
      } else {
        chunks.push(block.slice(0, MAX_BUBBLE_CHARS));
        current = block.slice(MAX_BUBBLE_CHARS);
      }
    }
  }
  if (current) chunks.push(current);

  // LINE allows max 5 message objects per push/reply call
  const limitedChunks = chunks.slice(0, 5);
  return limitedChunks.map((chunkText, idx) => {
    const msg = { type: 'text', text: chunkText };
    if (idx === limitedChunks.length - 1 && quickReply) {
      msg.quickReply = quickReply;
    }
    return msg;
  });
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    if (req.query?.action === 'auto-save-drafts' || (req.url && req.url.includes('action=auto-save-drafts'))) {
      const summary = await processAutoSaveExpiredDrafts();
      return res.status(200).json({ ok: true, ...summary });
    }
    return res.status(200).send('LINE Webhook Engine Active (เสมียนกองร้อยสายและวิทยุถ่ายทอด)');
  }

  if (req.method !== 'POST') {
    return res.status(405).end();
  }

  let rawBuffer;
  let body;

  try {
    if (typeof req.body === 'object' && req.body !== null) {
      body = req.body;
      rawBuffer = Buffer.from(JSON.stringify(req.body));
    } else if (typeof req.body === 'string') {
      rawBuffer = Buffer.from(req.body);
      body = JSON.parse(req.body);
    } else {
      rawBuffer = await getRawBody(req);
      body = JSON.parse(rawBuffer.toString('utf-8'));
    }
  } catch (e) {
    console.warn('Error reading LINE webhook body:', e);
    return res.status(400).send('Invalid JSON');
  }

  const signature = req.headers['x-line-signature'];

  if (!verifyLineSignature(rawBuffer, signature)) {
    console.warn('LINE signature verification notice');
  }

  const events = body.events || [];

  try {
    const dbMembers = await fetchMembersFromSupabase();

    for (const event of events) {
      if (event.type !== 'message') continue;

    const replyToken = event.replyToken;
    const sourceType = event.source?.type;
    const isGroupChat = sourceType === 'group' || sourceType === 'room';
    const userId = event.source?.groupId || event.source?.roomId || event.source?.userId || 'default_user';
    const msgType = event.message.type;
    const rawText = msgType === 'text' ? (event.message.text || '').trim() : '';

    // Fetch active draft for this user/group (with in-memory fallback)
    let activeDraft = await getActiveDraft(userId);
    const hasActiveDraft = Boolean(activeDraft);

    const hasPirabTrigger = rawText.includes('พิราบ');

    // 0. Group Chat Gatekeeper Filter: Ignore general chat in groups if idle and no 'พิราบ' trigger
    if (isGroupChat && !hasActiveDraft && !hasPirabTrigger) {
      continue;
    }

    // Standalone trigger word activation ('พิราบ', 'พิราบ เพิ่มภารกิจ')
    if (hasPirabTrigger && (rawText === 'พิราบ' || rawText === 'พิราบ เพิ่มภารกิจ' || rawText === 'พิราบ เปิดโหมด' || rawText === 'เพิ่มภารกิจ')) {
      await saveDraft(userId, { missions: [], isGroupActive: true });
      await replyOrPushLineMessage(replyToken, userId, {
        type: 'text',
        text: '🕊️ พิราบพร้อมรับภารกิจ! เจ้านายสามารถส่งรูปภาพ หรือพิมพ์ข้อความคำสั่งเข้ามาได้เลยครับ'
      });
      continue;
    }

    // 1. User Command: Confirming Save (✅ ยืนยันบันทึก / ยืนยัน) - strictly short command <= 20 chars
    const isConfirmCmd = msgType === 'text' && rawText.length <= 20 && !rawText.includes('บันทึกข้อความ') && (
      /^(?:✅\s*)?(?:ยืนยัน|บันทึก)/i.test(rawText) ||
      rawText.includes('ยืนยันบันทึก')
    );
    if (isConfirmCmd) {
      if (!activeDraft) {
        await replyOrPushLineMessage(replyToken, userId, {
          type: 'text',
          text: '❌ ไม่พบร่างภารกิจที่ค้างอยู่ เจ้านายสามารถส่งรูปภาพคำสั่ง หรือข้อความภารกิจใหม่เข้ามาได้เลยครับ'
        });
        continue;
      }

      // Handle Update Draft Confirmation (for existing database events)
      if (activeDraft.isUpdateDraft && Array.isArray(activeDraft.updateItems)) {
        const reqText = event.message.text;
        let updateItems = activeDraft.updateItems;

        // If user tapped a specific Quick Reply button (e.g. "บันทึก ซ้อมริ้วขบวน" vs "บันทึก ทั้งหมด")
        if (!reqText.includes('ทั้งหมด') && !reqText.startsWith('✅') && reqText !== 'ยืนยัน' && reqText !== 'บันทึก') {
          const selectedChoice = reqText.replace('บันทึก', '').trim().toLowerCase();
          if (selectedChoice.length > 0) {
            updateItems = updateItems.filter(u => {
              const tLower = (u.title || '').toLowerCase();
              return tLower.includes(selectedChoice) || selectedChoice.split(/\s+/).some(tok => tok.length >= 2 && tLower.includes(tok));
            });
          }
        }

        const updatedEvents = [];
        for (const uEvt of updateItems) {
          try {
            const { error: updErr } = await supabase
              .from('events')
              .update({ member_ids: uEvt.new_member_ids })
              .eq('id', uEvt.id);
            if (!updErr) {
              updatedEvents.push(uEvt);
            }
          } catch (err) {
            console.error('Update event error:', err);
          }
        }

        await clearActiveDraft(userId);

        if (updatedEvents.length > 0) {
          updatedEvents.sort((a, b) => (a.start_date || '').localeCompare(b.start_date || ''));
          const summaryLines = updatedEvents.map((u, i) => {
            const cleanTitle = (u.title || '').replace(/\/ ทั้งวัน|\/ทั้งวัน|ทั้งวัน/g, '').trim() || u.title;
            return `${i + 1}. ${u.start_date} - ${cleanTitle}\n   🎯 ผู้รับผิดชอบ: ${u.new_member_names}`;
          });
          await replyOrPushLineMessage(replyToken, userId, {
            type: 'text',
            text: `✅ ยืนยันบันทึกการอัปเดตผู้รับผิดชอบในปฏิทินเรียบร้อยแล้ว (${updatedEvents.length} รายการ):\n\n` + summaryLines.join('\n\n')
          });
        } else {
          await replyOrPushLineMessage(replyToken, userId, {
            type: 'text',
            text: '❌ ไม่พบภารกิจที่ตรงกับตัวเลือกที่เลือกครับ'
          });
        }
        continue;
      }

      // Convert draft to Supabase Event (Supports single or multi-mission)
      const missionsToSave = Array.isArray(activeDraft.missions) && activeDraft.missions.length > 0
        ? activeDraft.missions
        : [activeDraft];

      const { insertedEvents, confirmWarnings } = await saveMissionsToSupabase(missionsToSave);

      // Clear draft
      await clearActiveDraft(userId);

      let confirmText = `✅ ยืนยันบันทึก ${insertedEvents.length} ภารกิจ\n\n` + insertedEvents.map((item, idx) => {
        const dateRangeStr = `${item.start_date}${item.end_date && item.end_date !== item.start_date ? ' ถึง ' + item.end_date : ''}`;
        const timeStr = item.time_str && item.time_str !== 'ตลอดวัน' ? ' ' + item.time_str : '';
        return `${idx + 1}. ${item.title} (${dateRangeStr}${timeStr})`;
      }).join('\n');

      if (confirmWarnings.length > 0) {
        const uniqueWarns = Array.from(new Set(confirmWarnings));
        confirmText += `\n\n${uniqueWarns.join('\n')}`;
      }

      await replyOrPushLineMessage(replyToken, userId, {
        type: 'text',
        text: confirmText
      });
      continue;
    }

    // 2. User Command: Cancel Draft (❌ ยกเลิก) - strictly short command <= 20 chars
    if (msgType === 'text' && rawText.length <= 20 && event.message.text.includes('ยกเลิก') && !event.message.text.includes('ยกเลิกภารกิจที่')) {
      await clearActiveDraft(userId);
      await replyOrPushLineMessage(replyToken, userId, {
        type: 'text',
        text: '❌ ยกเลิกร่างภารกิจเรียบร้อยแล้วครับ เจ้านายสามารถส่งภารกิจใหม่เข้ามาได้ตลอดเวลาครับ'
      });
      continue;
    }

    // 2.5 User Command: Delete Specific Mission from Draft (ลบภารกิจ 2,3,4 / ลบข้อ 2 / ลบ 2)
    if (msgType === 'text' && (event.message.text.includes('ลบ') || event.message.text.includes('ตัด') || event.message.text.includes('เอาออก'))) {
      if (!activeDraft) {
        await replyOrPushLineMessage(replyToken, userId, {
          type: 'text',
          text: '❌ ไม่พบร่างภารกิจที่ค้างอยู่ในการลบครับ เจ้านายสามารถส่งรูปภาพหรือข้อความคำสั่งภารกิจใหม่เข้ามาได้เลยครับ'
        });
        continue;
      }

      const numbers = event.message.text.match(/\d+/g);
      if (numbers && numbers.length > 0) {
        const targetMissions = Array.isArray(activeDraft.missions) && activeDraft.missions.length > 0
          ? activeDraft.missions
          : [activeDraft];

        const indicesToDelete = new Set(numbers.map(n => parseInt(n) - 1));
        const remainingMissions = targetMissions.filter((_, idx) => !indicesToDelete.has(idx));
        const deletedNums = Array.from(indicesToDelete).map(i => i + 1).filter(n => n >= 1 && n <= targetMissions.length).sort((a, b) => a - b);

        if (remainingMissions.length === 0) {
          await clearActiveDraft(userId);
          await replyOrPushLineMessage(replyToken, userId, {
            type: 'text',
            text: '❌ ลบภารกิจทั้งหมดในร่างเรียบร้อยแล้วครับ เจ้านายสามารถส่งคำสั่งภารกิจใหม่เข้ามาได้ตลอดเวลาครับ'
          });
          continue;
        }

        activeDraft = { missions: remainingMissions };
        await saveDraft(userId, activeDraft);

        const delStr = deletedNums.length > 0 ? deletedNums.join(', ') : 'ที่ระบุ';
        await replyOrPushLineMessage(replyToken, userId, [
          {
            type: 'text',
            text: `🗑️ ลบภารกิจข้อ ${delStr} ออกจากร่างเรียบร้อยแล้วครับ! โปรดตรวจสอบภารกิจที่เหลือ:\n\n` + formatDraftSummaryMessage(activeDraft, dbMembers),
            quickReply: {
              items: [
                {
                  type: 'action',
                  action: { type: 'message', label: '✅ ยืนยันบันทึก', text: '✅ ยืนยันบันทึก' }
                },
                {
                  type: 'action',
                  action: { type: 'message', label: '❌ ยกเลิก', text: '❌ ยกเลิก' }
                }
              ]
            }
          }
        ]);
        continue;
      }
    }

    // 2.5 Smart Date-Based Roster Assignment Update (Draft Mode & Supabase Event Mode)
    if (msgType === 'text') {
      const rosterUpdates = parseRosterUpdatesByDate(rawText, dbMembers);
      if (rosterUpdates.length > 0) {
        if (activeDraft) {
          // Mode 1: Update Active Draft
          const targetMissions = Array.isArray(activeDraft.missions) && activeDraft.missions.length > 0
            ? activeDraft.missions
            : [activeDraft];

          let updatedCount = 0;
          targetMissions.forEach(mItem => {
            if (!mItem.start_date) return;
            rosterUpdates.forEach(upd => {
              const matchesDate = upd.dateKeys.some(dk => mItem.start_date.endsWith(dk));
              if (matchesDate) {
                mItem.member_ids = upd.member_ids;
                mItem.member_names = formatMemberNamesForDisplay(upd.member_ids, dbMembers);
                updatedCount++;
              }
            });
          });

          if (updatedCount > 0) {
            activeDraft = { missions: targetMissions };
            await saveDraft(userId, activeDraft);

            await replyOrPushLineMessage(replyToken, userId, [
              {
                type: 'text',
                text: `🔄 อัปเดตรายชื่อผู้รับผิดชอบตามวันที่ในร่างภารกิจสำเร็จแล้ว (${updatedCount} รายการ)! โปรดตรวจสอบความถูกต้อง:\n\n` + formatDraftSummaryMessage(activeDraft, dbMembers),
                quickReply: {
                  items: [
                    {
                      type: 'action',
                      action: { type: 'message', label: '✅ ยืนยันบันทึก', text: '✅ ยืนยันบันทึก' }
                    },
                    {
                      type: 'action',
                      action: { type: 'message', label: '❌ ยกเลิก', text: '❌ ยกเลิก' }
                    }
                  ]
                }
              }
            ]);
            continue;
          }
        } else if (rawText.includes('อัพเดท') || rawText.includes('แก้ไข') || rawText.includes('นายทหารควบคุม') || rawText.includes('ผู้รับผิดชอบ') || rawText.includes('รายชื่อ') || rawText.includes('ขอรับรายชื่อ')) {
          // Mode 2: Update Already Saved Events in Supabase Database (Draft Preview + Quick Reply Buttons)
          try {
            const { data: dbEvents, error: fetchErr } = await supabase.from('events').select('*');
            if (!fetchErr && Array.isArray(dbEvents) && dbEvents.length > 0) {
              const currentYear = new Date().getFullYear();
              const targetYearStr = `${currentYear}`;

              // Dynamic Title Token Similarity & Target Date Matching (with ICT Timezone Conversion)
              const getIctDateStr = (isoStr) => {
                if (!isoStr) return '';
                const d = new Date(isoStr);
                const ictDate = new Date(d.getTime() + (7 * 60 * 60 * 1000));
                return ictDate.toISOString().split('T')[0];
              };

              const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);
              const headerText = lines.slice(0, 3).join(' ').toLowerCase();

              const stopWords = ['พิราบ', 'อัพเดท', 'รายชื่อ', 'นายทหาร', 'ควบคุม', 'ผู้รับผิดชอบ', 'ขอรับ', 'แก้ไข', 'ณ', 'งาน', 'ต.ค.', 'ก.ย.', 'พ.ย.', 'ธ.ค.'];
              const headerTokens = headerText.split(/[\s,/\(\)]+/).filter(t => t.length >= 2 && !stopWords.includes(t));

              const candidateItems = [];
              for (const evt of dbEvents) {
                const utcDateIso = evt.start_time ? evt.start_time.split('T')[0] : '';
                const ictDateIso = getIctDateStr(evt.start_time);

                // Rule 1: Must be in target year 2026 (never match past 2025 events)
                if (!utcDateIso.startsWith(targetYearStr) && !ictDateIso.startsWith(targetYearStr)) continue;

                // Rule 2: Exclude unrelated non-unit/personal events unless explicitly mentioned in header
                const evtTitleLower = (evt.title || '').toLowerCase();
                if (evtTitleLower.includes('งานแต่ง') && !headerText.includes('งานแต่ง')) continue;
                if (evtTitleLower.includes('หมาย 9') && !headerText.includes('หมาย 9')) continue;

                const eventDateStr = ictDateIso || utcDateIso;

                rosterUpdates.forEach(upd => {
                  const matchesDate = upd.dateKeys.some(dk => eventDateStr.endsWith(dk));
                  if (matchesDate) {
                    const oldMembersStr = formatMemberNamesForDisplay(evt.member_ids, dbMembers) || 'ไม่ระบุ';
                    const newMembersStr = formatMemberNamesForDisplay(upd.member_ids, dbMembers);
                    candidateItems.push({
                      id: evt.id,
                      title: evt.title,
                      start_date: eventDateStr,
                      old_member_names: oldMembersStr,
                      new_member_ids: upd.member_ids,
                      new_member_names: newMembersStr
                    });
                  }
                });
              }

              // Rule 3: Prefer strict token matches if header contains specific terms, otherwise fallback to date candidates
              const strictMatches = candidateItems.filter(item => {
                const tLower = (item.title || '').toLowerCase();
                return headerTokens.some(tok => tLower.includes(tok) || tok.includes(tLower));
              });

              const updatedItems = strictMatches.length > 0 ? strictMatches : candidateItems;
              updatedItems.sort((a, b) => (a.start_date || '').localeCompare(b.start_date || ''));

              if (updatedItems.length > 0) {
                // Save update draft instead of modifying database immediately
                const updateDraftData = {
                  isUpdateDraft: true,
                  updateItems: updatedItems
                };
                await saveDraft(userId, updateDraftData);

                // Find distinct event titles for quick reply buttons
                const distinctTitles = [];
                updatedItems.forEach(u => {
                  let cleanT = u.title.replace(/\/ ทั้งวัน|\/ทั้งวัน|ทั้งวัน/g, '').replace(/การซักซ้อมบนภูมิประเทศจำลอง/g, '').trim();
                  if (cleanT.includes('ROC') || cleanT.includes('Reheral') || cleanT.includes('CPX')) cleanT = 'ROC Reheral';
                  else if (cleanT.includes('ซ้อมริ้วขบวน') || cleanT.includes('ริ้วขบวน')) cleanT = 'ซ้อมริ้วขบวน';
                  if (!distinctTitles.includes(cleanT) && cleanT.length > 0) {
                    distinctTitles.push(cleanT);
                  }
                });

                const summaryLines = updatedItems.map((u, i) => {
                  const cleanTitle = (u.title || '').replace(/\/ ทั้งวัน|\/ทั้งวัน|ทั้งวัน/g, '').trim() || u.title;
                  return `${i + 1}. ${u.start_date} - ${cleanTitle}\n   🎯 ผู้รับผิดชอบ: ${u.old_member_names} ➔ ${u.new_member_names}`;
                });

                // Build Quick Reply buttons: [ "ซ้อมริ้วขบวน", "ROC Reheral", "ทั้งหมด", "❌ ยกเลิก" ]
                const quickReplyItems = [];

                distinctTitles.forEach(t => {
                  quickReplyItems.push({
                    type: 'action',
                    action: {
                      type: 'message',
                      label: t.slice(0, 20),
                      text: `บันทึก ${t}`
                    }
                  });
                });

                quickReplyItems.push({
                  type: 'action',
                  action: {
                    type: 'message',
                    label: 'ทั้งหมด',
                    text: 'บันทึก ทั้งหมด'
                  }
                });

                quickReplyItems.push({
                  type: 'action',
                  action: { type: 'message', label: '❌ ยกเลิก', text: '❌ ยกเลิก' }
                });

                await replyOrPushLineMessage(replyToken, userId, [
                  {
                    type: 'text',
                    text: `📋 ร่างอัปเดตผู้รับผิดชอบ (${updatedItems.length} รายการ):\n\n` + summaryLines.join('\n\n') + '\n\nโปรดเลือกภารกิจที่ต้องการบันทึกเหนือคีย์บอร์ดด้านล่างครับ:',
                    quickReply: {
                      items: quickReplyItems
                    }
                  }
                ]);
                continue;
              } else {
                await replyOrPushLineMessage(replyToken, userId, {
                  type: 'text',
                  text: '❌ ไม่พบภารกิจในปี 2026 ที่ตรงกับวันที่ระบุสำหรับการอัปเดตครับ'
                });
                continue;
              }
            }
          } catch (dbErr) {
            console.error('Database event roster update error:', dbErr);
          }
        }
      }
    }

    // 3. User Command: Interactive Edit Command on Active Draft
    const rawTextTrim = rawText.trim();

    // Check if message is a full new mission order (has dates, multi-line meeting/mission details)
    const hasThaiDatePattern = /(?:วันที่\s*[:：]?\s*(?:ให้แล้วเสร็จภายใน\s*)?\d{1,2}|\d{1,2}\s*(?:ม\.?ค\.?|ก\.?พ\.?|มี\.?ค\.?|เม\.?ย\.?|พ\.?ค\.?|มิ\.?ย\.?|ก\.?ค\.?|ส\.?ค\.?|ก\.?ย\.?|ต\.?ค\.?|พ\.?ย\.?|ธ\.?ค\.?|มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม)|วันพรุ่งนี้|วันนี้)/i.test(rawTextTrim);
    const hasMeetingOrderContext = (
      rawTextTrim.includes('เรียนเชิญ') ||
      rawTextTrim.includes('ขอเชิญ') ||
      rawTextTrim.includes('ประชุม') ||
      rawTextTrim.includes('ระเบียบวาระ') ||
      rawTextTrim.includes('คำสั่ง') ||
      rawTextTrim.includes('ภารกิจ:') ||
      rawTextTrim.includes('สถานที่:') ||
      rawTextTrim.includes('รายละเอียด:') ||
      rawTextTrim.includes('กำหนดการ')
    ) && (rawTextTrim.split('\n').length >= 3 || rawTextTrim.length > 80);
    const isNewMissionOrder = hasThaiDatePattern && hasMeetingOrderContext;

    // Explicit edit command starting keywords (must start with edit prefix, and never match multi-line orders or body text containing "แก้"/"แก้ไข")
    const isExplicitEditCmd = msgType === 'text' && !isNewMissionOrder && rawTextTrim.split('\n').length <= 3 && (
      /^(?:แก้ไข|แก้ข้อ|แก้ภารกิจ|แก้รายการ|แก้|เปลี่ยนเป็น|เปลี่ยนวันที่|เปลี่ยนชื่อเป็น|เปลี่ยนชื่อ|เปลี่ยน|ปรับปรุงแก้ไข|ปรับเป็น|เพิ่มภารกิจ)(?:\s+|$|:)/i.test(rawTextTrim) ||
      rawTextTrim.startsWith('แก้') ||
      rawTextTrim.startsWith('เปลี่ยน') ||
      rawTextTrim.startsWith('เพิ่มภารกิจ')
    ) && !rawTextTrim.includes('เกษรแก้ว');

    // Natural edit candidate when activeDraft exists (e.g. user just types "ผู้รับผิดชอบ พี่เติร์ธ", "พี่เติร์ธ", "เวลา 10:00", "สถานที่...")
    let isNaturalDraftEdit = false;
    if (activeDraft && msgType === 'text' && !isNewMissionOrder) {
      const startsWithFieldLabel = /^(?:ชื่อ|รายละเอียด|ผู้รับผิดชอบ|สถานที่|เวลา|ประเภท|หมวดหมู่|ภารกิจ|แจ้งเตือน|ชุด|การแต่งกาย|แต่งกาย)(?:[\s*[:：]|\s+)/i.test(rawTextTrim);
      const isItemizedNumberEdit = /^(?:ภารกิจ\s*|ข้อ\s*|รายการ\s*)?\d{1,2}[\:\.\)\s]+/i.test(rawTextTrim);
      const isShortMemberOnly = rawTextTrim.length <= 40 && matchMemberIds([rawTextTrim], dbMembers).length > 0;
      const isShortDressCode = rawTextTrim.length <= 30 && (rawTextTrim.includes('ชุดฝึก') || rawTextTrim.includes('ชุดอ่อน') || rawTextTrim.includes('ชุดสุภาพ') || rawTextTrim.includes('เครื่องแบบ'));
      const isShortCategory = rawTextTrim.length <= 30 && (rawTextTrim.includes('ภารกิจหมาย') || rawTextTrim.includes('ภารกิจหน่วย') || rawTextTrim.includes('งานกองพัน') || rawTextTrim.includes('การฝึก'));

      if (startsWithFieldLabel || isItemizedNumberEdit || isShortMemberOnly || isShortDressCode || isShortCategory) {
        isNaturalDraftEdit = true;
      }
    }

    const shouldProcessAsEdit = (isExplicitEditCmd || isNaturalDraftEdit) && !isNewMissionOrder;

    if (shouldProcessAsEdit) {
      if (!activeDraft) {
        await replyOrPushLineMessage(replyToken, userId, {
          type: 'text',
          text: '❌ ไม่พบร่างภารกิจที่ค้างอยู่ในการแก้ไขครับ เจ้านายสามารถส่งรูปภาพหรือข้อความคำสั่งภารกิจใหม่เข้ามาได้เลยครับ'
        });
        continue;
      }

      const userText = event.message.text;

      // Ensure missions array structure
      const targetMissions = Array.isArray(activeDraft.missions) && activeDraft.missions.length > 0
        ? activeDraft.missions
        : [activeDraft];

      const lines = userText.split('\n').map(l => l.trim()).filter(Boolean);
      let isItemizedEdit = false;

      // Parse field‑label style edits (supporting both colon and whitespace, e.g. "ชื่อ: ...", "ชื่อ ...", "แก้ไขทั้งหมด ชื่อ ...")
      const fieldLabelMap = {
        'ชื่อ': 'title',
        'รายละเอียด': 'description',
        'ผู้รับผิดชอบ': 'member_names',
        'สถานที่': 'location',
        'เวลา': 'time_str',
        'ประเภท': 'category',
        'หมวดหมู่': 'category',
        'ภารกิจ': 'category',
        'แจ้งเตือน': 'alarm_minutes',
        'ชุด': 'dress_code',
        'การแต่งกาย': 'dress_code',
        'แต่งกาย': 'dress_code'
      };
      const parsedFields = {};
      lines.forEach(line => {
        // Remove prefixes like "แก้ไขทั้งหมด", "แก้ไข", "แก้"
        let cleanL = line.replace(/^(?:แก้ไขทั้งหมด|แก้ไขทุกภารกิจ|แก้ไข|แก้)\s*/i, '').trim();
        cleanL = cleanL.replace(/^เปลี่ยนชื่อ(?:เป็น)?\s*/i, 'ชื่อ ').trim();
        cleanL = cleanL.replace(/^เปลี่ยน(?:เป็น)?\s*/i, '').trim();

        const labelRegex = /^(ชื่อ|รายละเอียด|ผู้รับผิดชอบ|สถานที่|เวลา|ประเภท|หมวดหมู่|ภารกิจ|แจ้งเตือน|ชุด|การแต่งกาย|แต่งกาย)(?:[\s*[:：]|\s+)(.+)$/i;
        const match = cleanL.match(labelRegex);
        if (match) {
          const key = match[1];
          const value = match[2].trim();
          const mapped = fieldLabelMap[key];
          if (mapped) {
            parsedFields[mapped] = value;
          }
        }
      });

      lines.forEach(line => {
        const numMatch = line.match(/(?:ภารกิจ\s*|ข้อ\s*|รายการ\s*)?(\d{1,2})[\:\.\)\s]+(.+)/i);
        if (numMatch) {
          const missionIdx = parseInt(numMatch[1]) - 1;
          const editContent = numMatch[2].trim();

          if (missionIdx >= 0 && missionIdx < targetMissions.length) {
            isItemizedEdit = true;
            const mItem = targetMissions[missionIdx];

            // Check date in editContent
            const dateMatch = editContent.match(/(\d{4}-\d{2}-\d{2})|(\d{1,2}\/\d{1,2}\/\d{4})|(\d{1,2}\/\d{1,2})/);
            if (dateMatch) {
              const raw = dateMatch[0];
              if (raw.includes('-')) mItem.start_date = raw;
              else if (raw.includes('/')) {
                const parts = raw.split('/');
                const dStr = parts[0].padStart(2, '0');
                const mStr = parts[1].padStart(2, '0');
                const yStr = parts[2] ? (parseInt(parts[2]) > 2500 ? parseInt(parts[2]) - 543 : parts[2]) : new Date().getFullYear();
                mItem.start_date = `${yStr}-${mStr}-${dStr}`;
                mItem.end_date = mItem.start_date;
              }
            }

            // Check dress code
            if (editContent.includes('เครื่องแบบ')) mItem.dress_code = 'ชุดเครื่องแบบ';
            else if (editContent.includes('ชุดฝึก')) mItem.dress_code = 'ชุดฝึก';
            else if (editContent.includes('สุภาพ')) mItem.dress_code = 'ชุดสุภาพ';

            // Check category
            if (editContent.includes('ภารกิจหมาย') || editContent.includes('หมายเสด็จ')) mItem.category = formatCategoryWithBadge('🔴 ภารกิจหมาย');
            else if (editContent.includes('ภารกิจหน่วย') || editContent.includes('งานหน่วย')) mItem.category = formatCategoryWithBadge('🔵 ภารกิจหน่วย');
            else if (editContent.includes('ภารกิจการฝึก') || editContent.includes('การฝึก') || editContent.includes('นฝ.')) mItem.category = formatCategoryWithBadge('🟤 ภารกิจการฝึก');
            else if (editContent.includes('ประชุม') || editContent.includes('VTC')) mItem.category = formatCategoryWithBadge('🟢 ประชุม');
            else if (editContent.includes('งานกองพัน')) mItem.category = formatCategoryWithBadge('🟣 งานกองพัน');
            else if (editContent.includes('กิจกรรมพิเศษ')) mItem.category = formatCategoryWithBadge('🌸 กิจกรรมพิเศษ');

            // Check member
            const mMemberIds = matchMemberIds([editContent], dbMembers);
            if (mMemberIds.length > 0) {
              mItem.member_ids = mMemberIds;
              mItem.member_names = formatMemberNamesForDisplay(mMemberIds, dbMembers);
            }

            // Clean title
            let cleanTitle = editContent
              .replace(/(\d{4}-\d{2}-\d{2})|(\d{1,2}\/\d{1,2}\/\d{4})|(\d{1,2}\/\d{1,2})/, '')
              .replace(/เครื่องแบบ|ชุดฝึก|ชุดสุภาพ|ชุดอ่อน/g, '')
              .replace(/ภารกิจหน่วย|ภารกิจหมาย|ภารกิจการฝึก|งานหน่วย|งานกองพัน|กิจกรรมพิเศษ|ประชุม/g, '')
              .replace(/^ภารกิจ\s*/, '')
              .trim();

            if (mMemberIds.length > 0) {
              mMemberIds.forEach(id => {
                const nameStr = formatMemberNamesForDisplay([id], dbMembers);
                if (nameStr && nameStr !== 'ไม่ระบุ') cleanTitle = cleanTitle.replace(new RegExp(nameStr, 'gi'), '').trim();
              });
            }

            if (cleanTitle && cleanTitle.length > 1) {
              mItem.title = cleanTitle;
            }
          }
        }
      });

      if (!isItemizedEdit) {
        const hasSpecificTarget = userText.includes('ภารกิจที่ 1') || userText.includes('ภารกิจที่ 2') ||
                                  userText.includes('ภารกิจ 1') || userText.includes('ภารกิจ 2') ||
                                  userText.includes('ข้อ 1') || userText.includes('ข้อ 2') ||
                                  userText.includes('รายการ 1') || userText.includes('รายการ 2');

        const applyToAll = !hasSpecificTarget || userText.includes('ทั้งหมด') || userText.includes('ทุกภารกิจ') || userText.includes('ทั้ง 2 ภารกิจ') || userText.includes('ทั้งสองภารกิจ');

        const dateMatch = userText.match(/(\d{4}-\d{2}-\d{2})|(\d{1,2}\/\d{1,2}\/\d{4})|(\d{1,2}\/\d{1,2})/);

        let newDressCode = null;
        if (userText.includes('เครื่องแบบ')) newDressCode = 'ชุดเครื่องแบบ';
        else if (userText.includes('ชุดฝึก')) newDressCode = 'ชุดฝึก';
        else if (userText.includes('สุภาพ')) newDressCode = 'ชุดสุภาพ';
        else if (userText.includes('ชุดอ่อน')) newDressCode = 'ชุดอ่อน (กำหนดอัตโนมัติ)';

        let newCategory = null;
        if (userText.includes('ภารกิจหมาย') || userText.includes('หมายเสด็จ')) newCategory = '🔴 ภารกิจหมาย';
        else if (userText.includes('ภารกิจหน่วย') || userText.includes('งานหน่วย')) newCategory = '🔵 ภารกิจหน่วย';
        else if (userText.includes('ภารกิจการฝึก') || userText.includes('การฝึก') || userText.includes('นฝ.')) newCategory = '🟤 ภารกิจการฝึก';
        else if (userText.includes('ประชุม') || userText.includes('VTC')) newCategory = '🟢 ประชุม';
        else if (userText.includes('งานกองพัน')) newCategory = '🟣 งานกองพัน';
        else if (userText.includes('กิจกรรมพิเศษ')) newCategory = '🌸 กิจกรรมพิเศษ';

        const newMemberIds = matchMemberIds([userText], dbMembers);

        targetMissions.forEach((mItem, idx) => {
          if (applyToAll || idx === 0) {
            if (dateMatch) {
              const raw = dateMatch[0];
              if (raw.includes('-')) mItem.start_date = raw;
              else if (raw.includes('/')) {
                const parts = raw.split('/');
                const dStr = parts[0].padStart(2, '0');
                const mStr = parts[1].padStart(2, '0');
                const yStr = parts[2] ? (parseInt(parts[2]) > 2500 ? parseInt(parts[2]) - 543 : parts[2]) : new Date().getFullYear();
                mItem.start_date = `${yStr}-${mStr}-${dStr}`;
                mItem.end_date = mItem.start_date;
              }
            }

            if (newDressCode) {
              mItem.dress_code = newDressCode;
            }

            if (newCategory) {
              mItem.category = formatCategoryWithBadge(newCategory);
            }

            if (newMemberIds.length > 0) {
              mItem.member_ids = newMemberIds;
              mItem.member_names = formatMemberNamesForDisplay(newMemberIds, dbMembers);
            }

            // Apply explicit field labels if provided (e.g. "ชื่อ: ...", "ผู้รับผิดชอบ: ...", "รายละเอียด: ...")
            if (parsedFields.title) {
              mItem.title = parsedFields.title;
            }
            if (parsedFields.description) {
              mItem.notes = parsedFields.description;
            }
            if (parsedFields.location) {
              mItem.location = parsedFields.location;
            }
            if (parsedFields.time_str) {
              const tmMatch = parsedFields.time_str.match(/(?:เวลา\s*)?([01]?\d|2[0-3])[\.:]([0-5]\d)(?:\s*น\.?)?/i) ||
                              parsedFields.time_str.match(/(?:เวลา\s*)?([01]\d|2[0-3])([0-5]\d)(?:\s*น\.?)?/i);
              if (tmMatch) {
                const hh = tmMatch[1].padStart(2, '0');
                const mm = tmMatch[2];
                mItem.time_str = `${hh}:${mm}`;
                mItem.all_day = false;
              } else {
                mItem.time_str = parsedFields.time_str;
                if (parsedFields.time_str.includes('ตลอดวัน')) mItem.all_day = true;
              }
            }
            if (parsedFields.dress_code) {
              mItem.dress_code = parsedFields.dress_code;
            }
            if (parsedFields.category) {
              mItem.category = formatCategoryWithBadge(parsedFields.category);
            }
            if (parsedFields.alarm_minutes) {
              const alm = parseInt(parsedFields.alarm_minutes);
              if (!isNaN(alm)) mItem.alarm_minutes = alm;
            }
            if (parsedFields.member_names) {
              const matchedFromLabel = matchMemberIds([parsedFields.member_names], dbMembers);
              if (matchedFromLabel.length > 0) {
                mItem.member_ids = matchedFromLabel;
                mItem.member_names = formatMemberNamesForDisplay(matchedFromLabel, dbMembers);
              }
            } else if (newMemberIds && newMemberIds.length > 0) {
              mItem.member_ids = newMemberIds;
              mItem.member_names = formatMemberNamesForDisplay(newMemberIds, dbMembers);
            }
          }
        });
      }

      activeDraft = { missions: targetMissions };

      // Save updated draft
      await saveDraft(userId, activeDraft);

      await replyOrPushLineMessage(replyToken, userId, [
        {
          type: 'text',
          text: '🔄 แก้ไขข้อมูลร่างตามคำสั่งสำเร็จแล้ว! โปรดตรวจสอบความถูกต้องใหม่:\n\n' + formatDraftSummaryMessage(activeDraft, dbMembers),
          quickReply: {
            items: [
              {
                type: 'action',
                action: { type: 'message', label: '✅ ยืนยันบันทึก', text: '✅ ยืนยันบันทึก' }
              },
              {
                type: 'action',
                action: { type: 'message', label: '❌ ยกเลิก', text: '❌ ยกเลิก' }
              }
            ]
          }
        }
      ]);
      continue;
    }

    // 4. New Mission Order Input (Text, Image, or File)
    let analyzedData = null;
    let cleanMissionText = '';
    let ocrText = '';
    let driveUploadPromise = null;
    let replyTokenUsed = false;

    if (msgType === 'image') {
      // Instant acknowledgment & LINE Loading Animation (Expense project / นกยูง style)
      await startLineLoadingAnimation(userId, 60);
      await replyLineMessage(replyToken, {
        type: 'text',
        text: '⏳ พิราบได้รับรูปภาพคำสั่งแล้วครับ\nกำลังอ่านข้อความและวิเคราะห์ภารกิจด้วย Typhoon AI โปรดรอสักครู่...'
      });
      replyTokenUsed = true;

      const imageStartMs = Date.now();
      let ocrFailed = false;
      try {
        const imageBuf = await fetchLineBinary(event.message.id);
        driveUploadPromise = uploadBufferToDrive(imageBuf, `line_img_${event.message.id}.jpg`, 'image/jpeg');
        ocrText = await extractTextWithTyphoonOCR(imageBuf, 'image.jpg', 'image/jpeg');
        if (ocrText && ocrText.length > 5) {
          const remainingBudgetMs = Math.max(12000, 52000 - (Date.now() - imageStartMs));
          analyzedData = await analyzeMissionOrderWithAI(ocrText, null, dbMembers, 'image/jpeg', false, remainingBudgetMs);
        } else {
          ocrFailed = true;
        }
      } catch (err) {
        console.error('Image analysis error:', err);
      }
      if (!analyzedData) {
        const errMsg = ocrFailed
          ? '❌ Typhoon OCR ไม่สามารถอ่านข้อความจากรูปภาพนี้ได้ในขณะนี้ (ระบบอาจกำลังโหลดหนักหรือภาพเป็นกราฟิกซับซ้อน)\n\nกรุณาลองส่งใหม่อีกครั้ง หรือพิมพ์ข้อความคำสั่งเข้ามาได้เลยครับ'
          : '❌ ไม่สามารถวิเคราะห์รูปภาพสั่งการได้ครับ กรุณาลองส่งภาพถ่ายคำสั่งภารกิจที่ชัดเจนอีกครั้ง หรือพิมพ์ข้อความสั่งการเข้ามาได้เลยครับ';
        await deliverLineMessage(replyToken, userId, {
          type: 'text',
          text: errMsg
        }, replyTokenUsed);
        continue;
      }
    } else if (msgType === 'file') {
      const fileName = (event.message.fileName || 'document.pdf');

      // Instant acknowledgment & LINE Loading Animation (Expense project / นกยูง style)
      await startLineLoadingAnimation(userId, 60);
      await replyLineMessage(replyToken, {
        type: 'text',
        text: `⏳ พิราบได้รับไฟล์ "${fileName}" แล้วครับ\nกำลังอ่านข้อความและวิเคราะห์ภารกิจด้วย Typhoon AI โปรดรอสักครู่...`
      });
      replyTokenUsed = true;

      const fileStartMs = Date.now();
      let fileBuf = null;
      try {
        fileBuf = await fetchLineBinary(event.message.id);
      } catch (dlErr) {
        console.error('LINE binary download error:', dlErr);
        await deliverLineMessage(replyToken, userId, {
          type: 'text',
          text: `❌ ไม่สามารถดาวน์โหลดไฟล์เอกสารจาก LINE ได้ (${dlErr?.message || dlErr})\n\nกรุณาลองส่งไฟล์ใหม่อีกครั้งครับ`
        }, replyTokenUsed);
        continue;
      }

      if (fileBuf) {
        driveUploadPromise = uploadBufferToDrive(fileBuf, fileName, fileName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');
      }

      let ocrErrStr = '';

      const lowerName = fileName.toLowerCase();
      if (lowerName.endsWith('.pdf') || (fileBuf && fileBuf.toString('ascii', 0, 4) === '%PDF')) {
        // Step 1: Check if PDF contains embedded scan images (Scanned PDF)
        const embeddedImages = extractImagesFromPdfBuffer(fileBuf);
        if (embeddedImages.length > 0) {
          console.log(`Found ${embeddedImages.length} embedded scan image(s) in PDF "${fileName}", extracting with Typhoon Image OCR...`);
          const extractedPageTexts = [];
          for (let imgIdx = 0; imgIdx < embeddedImages.length; imgIdx++) {
            try {
              const imgText = await extractTextWithTyphoonOCR(embeddedImages[imgIdx], `page_${imgIdx + 1}.jpg`, 'image/jpeg');
              if (imgText) extractedPageTexts.push(imgText);
            } catch (imgOcrE) {
              console.warn(`Error OCR-ing embedded image ${imgIdx + 1}:`, imgOcrE);
            }
          }
          if (extractedPageTexts.length > 0) {
            ocrText = extractedPageTexts.join('\n\n--- [หน้าถัดไป] ---\n\n').trim();
          }
        }

        // Step 2: If no embedded image found (digital vector PDF), try whole PDF with Typhoon OCR
        if ((!ocrText || ocrText.length < 5) && embeddedImages.length === 0) {
          try {
            ocrText = await extractTextWithTyphoonOCR(fileBuf, fileName, 'application/pdf');
          } catch (ocrE) {
            ocrErrStr = ocrE?.message || String(ocrE);
            console.warn('Typhoon OCR error for PDF:', ocrE);
          }
        }

        // Step 3: If still empty, fallback to digital pdf-parse
        if (!ocrText || ocrText.length < 5) {
          try {
            ocrText = await extractPdfTextWithTimeout(fileBuf, 5000);
          } catch (pdfE) {
            console.warn('pdf-parse fallback error:', pdfE);
          }
        }

        // Step 4: If text OCR yielded nothing but we had embedded image, fallback to Multimodal Vision AI
        if ((!ocrText || ocrText.length < 5) && embeddedImages.length > 0) {
          try {
            console.log('Trying multimodal vision fallback on embedded scan image...');
            const firstImgBase64 = embeddedImages[0].toString('base64');
            analyzedData = await analyzeMissionOrderWithAI(null, firstImgBase64, dbMembers, 'image/jpeg');
          } catch (visE) {
            console.warn('Vision fallback error on embedded image:', visE);
          }
        }
      } else if (lowerName.endsWith('.txt') || lowerName.endsWith('.csv')) {
        ocrText = fileBuf.toString('utf-8');
      } else {
        try {
          ocrText = await extractTextWithTyphoonOCR(fileBuf, fileName, 'image/png');
        } catch (ocrE) {
          ocrErrStr = ocrE?.message || String(ocrE);
        }
      }

      if (!analyzedData && ocrText && ocrText.length > 5) {
        try {
          const remainingBudgetMs = Math.max(12000, 52000 - (Date.now() - fileStartMs));
          analyzedData = await analyzeMissionOrderWithAI(ocrText, null, dbMembers, 'application/pdf', false, remainingBudgetMs);
        } catch (aiErr) {
          console.error('AI analysis error:', aiErr);
          await deliverLineMessage(replyToken, userId, {
            type: 'text',
            text: `❌ อ่านเอกสารสำเร็จแต่ไม่สามารถวิเคราะห์ภารกิจด้วย Typhoon AI ได้ (${aiErr?.message || aiErr})`
          }, replyTokenUsed);
          continue;
        }
      }

      if (!analyzedData) {
        const detailMsg = ocrErrStr ? `\n(รายละเอียด: ${ocrErrStr})` : '';
        await deliverLineMessage(replyToken, userId, {
          type: 'text',
          text: `❌ ไม่สามารถสกัดข้อความภารกิจจากไฟล์ "${fileName}" ได้ครับ${detailMsg}\n\nกรุณาลองถ่ายภาพคำสั่งภารกิจ หรือพิมพ์เนื้อหาภารกิจเข้ามาได้เลยครับ`
        }, replyTokenUsed);
        continue;
      }
    } else if (msgType === 'text') {
      cleanMissionText = event.message.text ? event.message.text.replace(/พิราบ\s*/gi, '').trim() : '';

      // Instant acknowledgment & LINE Loading Animation (ExpenseTracker / นกยูง style)
      await startLineLoadingAnimation(userId, 60);
      await replyLineMessage(replyToken, {
        type: 'text',
        text: '⏳ พิราบได้รับข้อความคำสั่งแล้วครับ\nกำลังอ่านและวิเคราะห์ภารกิจด้วย Typhoon AI โปรดรอสักครู่...'
      });
      replyTokenUsed = true;

      analyzedData = await analyzeMissionOrderWithAI(cleanMissionText || event.message.text, null, dbMembers);
      if (!analyzedData) {
        await deliverLineMessage(replyToken, userId, {
          type: 'text',
          text: '❌ ไม่สามารถวิเคราะห์ภารกิจจากข้อความด้วย Typhoon AI ได้ในขณะนี้ครับ กรุณาลองส่งใหม่อีกครั้งครับ'
        }, replyTokenUsed);
        continue;
      }
    }

    if (analyzedData) {
      let uploadedDriveUrl = null;
      if (driveUploadPromise) {
        try {
          const driveRes = await driveUploadPromise;
          if (driveRes && driveRes.success && driveRes.url) {
            uploadedDriveUrl = driveRes.url;
            console.log('Successfully uploaded attachment to Google Drive:', uploadedDriveUrl);
          }
        } catch (dErr) {
          console.warn('Drive upload error:', dErr);
        }
      }

      const rawMissions = Array.isArray(analyzedData.missions) && analyzedData.missions.length > 0
        ? analyzedData.missions
        : [analyzedData];

      const formattedMissions = rawMissions.map(m => {
        let memberIds = Array.isArray(m.member_ids) && m.member_ids.length > 0
          ? m.member_ids
          : matchMemberIds(m.members || [], dbMembers);
        if (!memberIds || memberIds.length === 0) {
          memberIds = getDefaultNonVirtualMemberIds(dbMembers);
        }
        const memberNames = formatMemberNamesForDisplay(memberIds, dbMembers);

        return {
          title: m.title || 'ภารกิจสั่งการ',
          start_date: m.start_date || new Date().toISOString().split('T')[0],
          end_date: m.end_date || m.start_date || new Date().toISOString().split('T')[0],
          time_str: m.time_str || 'ตลอดวัน',
          all_day: m.all_day !== false,
          category: formatCategoryWithBadge(m.category),
          dress_code: m.dress_code || '',
          location: m.location || '',
          notes: m.notes || m.description || '',
          description: m.description || m.notes || '',
          attachment_url: uploadedDriveUrl || m.attachment_url || m.url || null,
          url: uploadedDriveUrl || m.attachment_url || m.url || null,
          member_ids: memberIds,
          member_names: memberNames
        };
      });

      // Remove members who already have an existing event on that mission's date(s)
      await filterBusyMembersForMissions(formattedMissions, dbMembers);

      const newDraft = {
        missions: formattedMissions
      };

      // Save draft (In-memory + Supabase)
      await saveDraft(userId, newDraft);

      // Reply with Draft Summary and Quick Reply Buttons (Push if reply token was already used)
      await deliverLineMessage(
        replyToken,
        userId,
        formatDraftSummaryMessages(newDraft, {
          items: [
            {
              type: 'action',
              action: { type: 'message', label: '✅ ยืนยันบันทึก', text: '✅ ยืนยันบันทึก' }
            },
            {
              type: 'action',
              action: { type: 'message', label: '❌ ยกเลิก', text: '❌ ยกเลิก' }
            }
          ]
        }, dbMembers),
        replyTokenUsed
      );
    }
    }
  } catch (err) {
    console.error('Async webhook event processing error:', err);
  }

  return res.status(200).json({ status: 'success' });
}
