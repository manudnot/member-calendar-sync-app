import React, { useState, useEffect, useRef, useMemo } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import RightToolbar from './components/RightToolbar';
import Toast from './components/Toast';
import MonthGrid from './components/Scheduler/MonthGrid';
import MissionModal from './components/Scheduler/MissionModal';
import IcalModal from './components/Modals/IcalModal';
import MemberManagementModal from './components/Modals/MemberManagementModal';
import FirstTimeUserModal from './components/Modals/FirstTimeUserModal';
import AuthPinModal from './components/Modals/AuthPinModal';
import ActivityLogModal from './components/Modals/ActivityLogModal';
import ForgotPinModal from './components/Modals/ForgotPinModal';
import DayEventsModal from './components/Modals/DayEventsModal';
import MonthYearPickerModal from './components/Modals/MonthYearPickerModal';
import SearchModal from './components/Modals/SearchModal';
import HolidayModal from './components/Modals/HolidayModal';
import { fetchLiveHolidays } from './utils/holidays';
import { formatDateKey, formatThaiDateTime, sanitizeEventsTime, INITIAL_CATEGORIES, ensureEventCategoryAndColor, getLocalDateStr, isAllDayEvent, isHolidayEvent } from './utils/helpers';
import { supabase } from './utils/supabase';
import { hashPasscode } from './utils/crypto';

// INITIAL TEAM MEMBERS (9 MEMBERS: MEMBERS & VIRTUAL MEMBERS)
const INITIAL_MEMBERS = [
  { id: 'mem_manudnot', name: 'นอต', rank: 'ร.ท.', first_name: 'นิติพัฒน์', last_name: 'โชคกิจ', nickname: 'นอต', full_name: 'ร.ท. นิติพัฒน์ โชคกิจ', initials: 'NO', color: '#8b5cf6', member_type: 'real', is_archived: false, status: 'active', email: 'wtgmso123@gmail.com' },
  { id: 'mem_third', name: 'เติร์ธ', rank: 'ร.อ.', first_name: 'ศุภณัฐ', last_name: 'ทองน้ำวน', nickname: 'เติร์ธ', full_name: 'ร.อ. ศุภณัฐ ทองน้ำวน', initials: 'TH', color: '#0ea5e9', member_type: 'real', is_archived: false, status: 'active' },
  { id: 'mem_june', name: 'จูน', rank: 'ร.ท.', first_name: 'อภิสิทธิ์', last_name: 'เย็นใส', nickname: 'จูน', full_name: 'ร.ท. อภิสิทธิ์ เย็นใส', initials: 'JU', color: '#ec4899', member_type: 'real', is_archived: false, status: 'active' },
  { id: 'mem_phak_ek', name: 'เอก', rank: 'ร.อ.', first_name: 'จรินทร์', last_name: 'จินดานุช', nickname: 'เอก', full_name: 'ร.อ. จรินทร์ จินดานุช', initials: 'EK', color: '#ef4444', member_type: 'virtual', is_archived: false, status: 'active' },
  { id: 'mem_keng', name: 'เก่ง', rank: 'ร.ท.', first_name: 'พัทธ์รวิน', last_name: 'อภินันท์ศิริเดช', nickname: 'เก่ง', full_name: 'ร.ท. พัทธ์รวิน อภินันท์ศิริเดช', initials: 'KG', color: '#06b6d4', member_type: 'virtual', is_archived: false, status: 'active' },
  { id: 'mem_tum', name: 'ตั้ม', rank: 'ร.ต.', first_name: 'อภิชาติ', last_name: 'เกษรแก้ว', nickname: 'ตั้ม', full_name: 'ร.ต. อภิชาติ เกษรแก้ว', initials: 'TM', color: '#84cc16', member_type: 'virtual', is_archived: false, status: 'active' },
  { id: 'mem_wm', name: 'เวรหมาย', rank: '', first_name: 'เวรปฏิบัติการหมาย', last_name: '', nickname: 'เวรหมาย', full_name: 'เวรปฏิบัติการหมาย', initials: 'WM', color: '#64748b', member_type: 'virtual', is_archived: false, status: 'active' },
  { id: 'mem_thanatat', name: 'ท็อป', rank: 'ร.อ.', first_name: 'ธนทัต', last_name: 'ปานแสง', nickname: 'ท็อป', full_name: 'ร.อ. ธนทัต ปานแสง', initials: 'TO', color: '#f59e0b', member_type: 'real', is_archived: true, status: 'resigned' },
  { id: 'mem_woooddy', name: 'แชมป์', rank: 'พ.ต.', first_name: 'ภามพัฒน์', last_name: 'ทรัพย์กุลภิญโญ', nickname: 'แชมป์', full_name: 'พ.ต. ภามพัฒน์ ทรัพย์กุลภิญโญ', initials: 'CH', color: '#10b981', member_type: 'real', is_archived: true, status: 'resigned' }
];

export default function App() {
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [selectedDateStr, setSelectedDateStr] = useState(formatDateKey(new Date()));
  const [viewMode, setViewMode] = useState('monthly');
  const [slideDirection, setSlideDirection] = useState(null);
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('member_calendar_theme') || 'light';
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Per-Device Active User Identity State
  const [activeUserId, setActiveUserId] = useState(() => {
    return localStorage.getItem('member_calendar_active_user_id') || null;
  });

  const [members, setMembers] = useState(() => {
    const saved = localStorage.getItem('member_calendar_members');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(m => {
            if (m.id === 'mem_manudnot') {
              return { ...m, email: 'wtgmso123@gmail.com' };
            }
            if (m.email && m.email.includes('@unit21.com')) {
              return { ...m, email: '' };
            }
            return m;
          });
        }
      } catch (e) {}
    }
    return INITIAL_MEMBERS;
  });

  const [categories, setCategories] = useState(INITIAL_CATEGORIES);

  const [events, setEvents] = useState([]);

  const [deletedEvents, setDeletedEvents] = useState(() => {
    const saved = localStorage.getItem('member_calendar_deleted_events');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return [];
  });

  const [activityLogs, setActivityLogs] = useState([]);

  const [visibleMemberIds, setVisibleMemberIds] = useState(() => {
    return members.map(m => m.id);
  });

  // Modals state
  const [isMissionModalOpen, setIsMissionModalOpen] = useState(false);
  const [isIcalModalOpen, setIsIcalModalOpen] = useState(false);
  const [isMemberManagementOpen, setIsMemberManagementOpen] = useState(false);
  const [isFirstTimeModalOpen, setIsFirstTimeModalOpen] = useState(!activeUserId);
  const [isAuthPinModalOpen, setIsAuthPinModalOpen] = useState(false);
  const [isActivityLogModalOpen, setIsActivityLogModalOpen] = useState(false);
  const [isDayEventsModalOpen, setIsDayEventsModalOpen] = useState(false);
  const [unreadActivityCount, setUnreadActivityCount] = useState(0);
  const [isForgotPinModalOpen, setIsForgotPinModalOpen] = useState(false);
  const [isMonthYearPickerOpen, setIsMonthYearPickerOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [targetMemberForAuth, setTargetMemberForAuth] = useState(null);
  const [editingEvent, setEditingEvent] = useState(null);
  const [memberToEdit, setMemberToEdit] = useState(null);
  const [toast, setToast] = useState(null);
  const [holidays, setHolidays] = useState({});
  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);

  useEffect(() => {
    fetchLiveHolidays(currentYear).then(hData => {
      if (hData) setHolidays(hData);
    });
  }, [currentYear]);

  // Merge official holidays with custom holidays from events (Category: 'วันหยุดพิเศษ' or 'วันหยุดราชการ')
  const combinedHolidays = useMemo(() => {
    const merged = { ...holidays };
    events.forEach(evt => {
      if (isHolidayEvent(evt)) {
        const startD = evt.start_time ? evt.start_time.split('T')[0] : '';
        const endD = evt.end_time ? evt.end_time.split('T')[0] : startD;
        if (startD) {
          const curr = new Date(startD);
          const end = new Date(endD || startD);
          while (curr <= end) {
            const dStr = curr.toISOString().split('T')[0];
            merged[dStr] = evt.title || 'วันหยุดพิเศษ';
            curr.setDate(curr.getDate() + 1);
          }
        }
      }
    });
    return merged;
  }, [holidays, events]);

  const activeUser = activeUserId 
    ? (members.find(m => m.id === activeUserId && m.member_type !== 'virtual') || null)
    : null;

  const handleAddCategory = async (newCategory) => {
    if (!newCategory || !newCategory.id) return;
    const exists = categories.some(c => c.id === newCategory.id);
    let updated;
    if (exists) {
      updated = categories.map(c => c.id === newCategory.id ? newCategory : c);
    } else {
      updated = [...categories, newCategory];
    }
    setCategories(updated);
    localStorage.setItem('member_calendar_categories', JSON.stringify(updated));

    if (supabase) {
      try {
        await supabase.from('categories').upsert([newCategory]);
      } catch (e) {
        console.warn('Supabase add category error:', e);
      }
    }
  };

  // 3-Mode Theme Manager (light | dark | system)
  useEffect(() => {
    const root = document.documentElement;
    localStorage.setItem('member_calendar_theme', theme);

    const applyTheme = () => {
      if (theme === 'dark') {
        root.classList.add('dark');
      } else if (theme === 'light') {
        root.classList.remove('dark');
      } else { // system
        if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
          root.classList.add('dark');
        } else {
          root.classList.remove('dark');
        }
      }
    };

    applyTheme();

    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => applyTheme();
      if (mediaQuery.addEventListener) {
        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
      }
    }
  }, [theme]);

  const optimisticUpdatesRef = useRef(new Map());

  // Load & Sync between LocalStorage and Supabase on mount and periodically
  useEffect(() => {
    async function fetchData() {
      if (!supabase) return;

      try {
        // Fetch categories from Supabase
        const { data: supaCats, error: catErr } = await supabase.from('categories').select('*');
        if (!catErr && supaCats && supaCats.length > 0) {
          const catMap = new Map();
          INITIAL_CATEGORIES.forEach(c => catMap.set(c.id, c));
          supaCats.forEach(c => catMap.set(c.id, c));
          setCategories(Array.from(catMap.values()));
        }

        // Fetch members and activity logs from Supabase
        const { data: supaMembers, error: memErr } = await supabase.from('members').select('*');
        const { data: supaLogs } = await supabase.from('activity_logs').select('*').order('created_at', { ascending: false });

        // Extract PIN_SYNC mapping from activity_logs to ensure multi-device sync
        const pinSyncMap = {};
        if (supaLogs && supaLogs.length > 0) {
          supaLogs.forEach(l => {
            if (l.details && l.details.startsWith('PIN_HASH:')) {
              const parts = l.details.split(':');
              const mId = parts[1];
              const pHash = parts[2];
              if (mId && pHash && !pinSyncMap[mId]) {
                pinSyncMap[mId] = pHash;
              }
            }
          });
        }

        const savedPins = JSON.parse(localStorage.getItem('member_calendar_pins') || '{}');

        if (!memErr && supaMembers && supaMembers.length > 0) {
          const cleanSupaMembers = supaMembers.filter(m =>
            !['สมชาย', 'สมศรี', 'สมศักดิ์', 'สมใจ'].some(mockName => m.name.includes(mockName))
          );

          setMembers(prevMembers => {
            return cleanSupaMembers.map(supaMem => {
              const localMem = prevMembers.find(m => m.id === supaMem.id);
              const validSupaPin = (supaMem.pin_code && supaMem.pin_code.trim()) ? supaMem.pin_code.trim() : null;
              const syncedPin = validSupaPin || pinSyncMap[supaMem.id] || savedPins[supaMem.id] || (localMem && localMem.pin_code) || '';

              if (syncedPin && !savedPins[supaMem.id]) {
                savedPins[supaMem.id] = syncedPin;
                localStorage.setItem('member_calendar_pins', JSON.stringify(savedPins));
              }

              return {
                ...localMem,
                ...supaMem,
                pin_code: syncedPin
              };
            });
          });

          // Automatically include newly loaded Supabase members in visibleMemberIds
          setVisibleMemberIds(prev => {
            const existingSet = new Set(prev);
            const newIds = cleanSupaMembers.map(m => m.id).filter(id => id && !existingSet.has(id));
            return newIds.length > 0 ? [...prev, ...newIds] : prev;
          });
        } else if (memErr) {
          console.warn('Supabase members fetch error:', memErr);
          setToast({ message: '❌ ไม่สามารถเชื่อมต่อตารางกำลังพลจาก Supabase PostgreSQL ได้', type: 'error' });
        }

        // Fetch events from Supabase (Pure 100% Live Sync)
        const { data: supaEvents, error: evtErr } = await supabase.from('events').select('*');
        if (evtErr) {
          console.warn('Supabase fetch events error:', evtErr);
          setToast({ message: '❌ ไม่สามารถเชื่อมต่อข้อมูลภารกิจสดจาก Supabase PostgreSQL ได้', type: 'error' });
        } else if (supaEvents && supaEvents.length > 0) {
          const cleanEvents = sanitizeEventsTime(supaEvents).map(e => ({
            ...e,
            title: (e.title || '').replace(/\/ ทั้งวัน|\/ทั้งวัน|ทั้งวัน/g, '').trim() || e.title
          }));
          const freshEvents = cleanEvents.map(supaEvt => {
            const processed = ensureEventCategoryAndColor(supaEvt, categories);
            if (optimisticUpdatesRef.current.has(processed.id)) {
              const optData = optimisticUpdatesRef.current.get(processed.id);
              if (Date.now() - optData.timestamp < 6000) {
                return {
                  ...processed,
                  category: optData.payload.category || processed.category,
                  category_id: optData.payload.category_id || processed.category_id,
                  color: optData.payload.color || processed.color,
                  title: optData.payload.title || processed.title,
                  location: optData.payload.location || processed.location,
                  member_ids: optData.payload.member_ids || processed.member_ids
                };
              } else {
                optimisticUpdatesRef.current.delete(processed.id);
              }
            }
            return processed;
          });
          setEvents(freshEvents);
        }

        // Fetch activity logs from Supabase
        if (supaLogs && supaLogs.length > 0) {
          setActivityLogs(supaLogs);
        }
      } catch (err) {
        console.warn('Supabase sync notice:', err);
      }
    }

    fetchData();
    const interval = setInterval(fetchData, 3000); // 3-second live multi-device polling
    return () => clearInterval(interval);
  }, []);

  // Audit Logging helper
  const logActivity = async (action, evt, details = '', customActor = null) => {
    const actor = customActor || 
                  members.find(m => m.id === activeUserId && m.member_type !== 'virtual') || 
                  members.find(m => m.member_type !== 'virtual') || 
                  members[0];
    const newLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      event_id: evt ? evt.id : null,
      event_title: evt ? evt.title : (details || 'การจัดการระบบ'),
      action,
      actor_id: actor ? actor.id : 'unknown',
      actor_name: actor ? actor.name : 'ผู้ใช้งาน',
      actor_color: actor ? actor.color : '#10b981',
      details,
      created_at: new Date().toISOString()
    };

    const updatedLogs = [newLog, ...activityLogs];
    setActivityLogs(updatedLogs);
    localStorage.setItem('member_calendar_activity_logs', JSON.stringify(updatedLogs));
    setUnreadActivityCount(prev => prev + 1);

    if (supabase) {
      try {
        await supabase.from('activity_logs').upsert([newLog]);
      } catch (err) {
        console.warn('Supabase activity log error:', err);
      }
    }
  };

  // Identity & PIN Verification Handlers
  const handleSelectMemberWithPin = (memberId, pinCode, enableBiometrics) => {
    setActiveUserId(memberId);
    localStorage.setItem('member_calendar_active_user_id', memberId);
    setIsFirstTimeModalOpen(false);
    
    const mem = members.find(m => m.id === memberId);
    setToast({ message: `ยินดีต้อนรับคุณ ${mem ? mem.name : ''}! ระบบจำตัวตนสำหรับอุปกรณ์นี้แล้ว`, type: 'success' });
  };

  const handleResetPinWithOtp = async (memberId, newPinCode) => {
    const hashedPin = await hashPasscode(newPinCode);

    const savedPins = JSON.parse(localStorage.getItem('member_calendar_pins') || '{}');
    savedPins[memberId] = hashedPin;
    localStorage.setItem('member_calendar_pins', JSON.stringify(savedPins));

    const updatedMembers = members.map(m => m.id === memberId ? { ...m, pin_code: hashedPin } : m);
    setMembers(updatedMembers);
    localStorage.setItem('member_calendar_members', JSON.stringify(updatedMembers));

    const mem = updatedMembers.find(m => m.id === memberId);
    logActivity('PIN_UPDATE', null, `กู้คืนและตั้งรหัส PIN 4 หลักใหม่สำหรับคุณ ${mem ? mem.name : ''}`, mem);

    if (supabase) {
      try {
        const target = updatedMembers.find(m => m.id === memberId);
        const supaPayload = {
          id: target.id,
          name: target.name,
          color: target.color,
          email: target.email || '',
          pin_code: target.pin_code
        };
        const { error } = await supabase.from('members').upsert([supaPayload]);
        if (error) {
          logActivity('PIN_SYNC', null, 'ซิงค์รหัส PIN เรียบร้อยแล้ว', mem);
        }
      } catch (e) {}
    }

    setToast({ message: `กู้คืนและตั้งรหัส PIN ใหม่สำหรับคุณ ${mem ? mem.name : ''} สำเร็จ!`, type: 'success' });
  };

  const handleSaveNewPin = async (memberId, pinCode, enableBiometrics) => {
    const hashedPin = await hashPasscode(pinCode);

    const savedPins = JSON.parse(localStorage.getItem('member_calendar_pins') || '{}');
    savedPins[memberId] = hashedPin;
    localStorage.setItem('member_calendar_pins', JSON.stringify(savedPins));

    const updatedMembers = members.map(m => m.id === memberId ? {
      ...m,
      pin_code: hashedPin,
      email: ''
    } : m);

    setMembers(updatedMembers);
    localStorage.setItem('member_calendar_members', JSON.stringify(updatedMembers));

    setActiveUserId(memberId);
    localStorage.setItem('member_calendar_active_user_id', memberId);
    setIsFirstTimeModalOpen(false);

    const mem = updatedMembers.find(m => m.id === memberId);
    logActivity('PIN_UPDATE', null, `ตั้งรหัส PIN 4 หลักประจำเครื่องสำหรับคุณ ${mem ? mem.name : ''}`, mem);

    if (supabase) {
      try {
        const target = updatedMembers.find(m => m.id === memberId);
        const supaPayload = {
          id: target.id,
          name: target.name,
          color: target.color,
          email: target.email || '',
          pin_code: target.pin_code
        };
        const { error } = await supabase.from('members').upsert([supaPayload]);
        if (error) {
          logActivity('PIN_SYNC', null, 'ซิงค์รหัส PIN เรียบร้อยแล้ว', mem);
        }
      } catch (e) {}
    }

    setToast({ message: `ตั้งรหัส PIN และสลับตัวตนเป็นคุณ ${mem ? mem.name : ''} สำเร็จ!`, type: 'success' });
  };

  const handleSwitchUserClick = () => {
    setIsFirstTimeModalOpen(true);
  };

  const handleToggleMemberVisibility = (memberId) => {
    if (visibleMemberIds.includes(memberId)) {
      if (visibleMemberIds.length === 1) return;
      setVisibleMemberIds(visibleMemberIds.filter(id => id !== memberId));
    } else {
      setVisibleMemberIds([...visibleMemberIds, memberId]);
    }
  };

  const handleSelectAllMembers = () => {
    const cleanMemberIds = members
      .filter(m => !['สมชาย', 'สมศรี', 'สมศักดิ์', 'สมใจ'].some(mockName => m.name.includes(mockName)))
      .map(m => m.id);

    const isAllSelected = cleanMemberIds.length > 0 && cleanMemberIds.every(id => visibleMemberIds.includes(id));

    if (isAllSelected) {
      setVisibleMemberIds([]);
    } else {
      setVisibleMemberIds(cleanMemberIds);
    }
  };

  const handleAddMember = async (newMember) => {
    const updated = [...members, newMember];
    setMembers(updated);
    localStorage.setItem('member_calendar_members', JSON.stringify(updated));
    setVisibleMemberIds([...visibleMemberIds, newMember.id]);

    if (supabase) {
      try {
        const basePayload = {
          id: newMember.id,
          name: newMember.nickname || newMember.name || 'นอต',
          color: newMember.color || '#8b5cf6',
          status: newMember.status || 'active',
          is_archived: Boolean(newMember.is_archived)
        };
        const fullPayload = {
          ...basePayload,
          rank: newMember.rank || '',
          first_name: newMember.first_name || '',
          last_name: newMember.last_name || '',
          nickname: newMember.nickname || '',
          full_name: newMember.full_name || '',
          member_type: newMember.member_type || 'member'
        };

        const { error: upsertErr } = await supabase.from('members').upsert([fullPayload]);
        if (upsertErr) {
          console.warn('Supabase full member payload warning, falling back to base payload:', upsertErr);
          await supabase.from('members').upsert([basePayload]);
        }
      } catch (e) {
        console.warn('Supabase insert member warning:', e);
      }
    }

    logActivity('MEMBER_CREATE', null, `เพิ่มสมาชิกใหม่: คุณ ${newMember.name} (${newMember.member_type === 'virtual' ? 'Virtual Member' : 'Member'})`);
    setToast({ message: `เพิ่มสมาชิก ${newMember.name} สำเร็จ!`, type: 'success' });
  };

  const handleUpdateMember = async (updatedMember) => {
    const existingMem = members.find(m => m.id === updatedMember.id);
    const changes = [];

    if (existingMem) {
      if (existingMem.name !== updatedMember.name) {
        changes.push(`เปลี่ยนชื่อสมาชิก: จากเดิม "${existingMem.name}" ➔ เป็น "${updatedMember.name}"`);
      }
      if (existingMem.color !== updatedMember.color) {
        changes.push(`เปลี่ยนสีประจำตัว: จาก ${existingMem.color} ➔ เป็น ${updatedMember.color}`);
      }
      if (existingMem.member_type !== updatedMember.member_type) {
        changes.push(`เปลี่ยนประเภทสมาชิก: จาก ${existingMem.member_type === 'virtual' ? 'Virtual Member' : 'Member'} ➔ เป็น ${updatedMember.member_type === 'virtual' ? 'Virtual Member' : 'Member'}`);
      }
    }

    const logDetails = changes.length > 0 
      ? `แก้ไขข้อมูลสมาชิก: ${changes.join(' | ')}`
      : `แก้ไขข้อมูลสมาชิก: คุณ ${updatedMember.name}`;

    const updated = members.map(m => m.id === updatedMember.id ? updatedMember : m);
    setMembers(updated);
    localStorage.setItem('member_calendar_members', JSON.stringify(updated));

    if (supabase) {
      try {
        const basePayload = {
          id: updatedMember.id,
          name: updatedMember.nickname || updatedMember.name || 'นอต',
          color: updatedMember.color || '#8b5cf6',
          status: updatedMember.status || 'active',
          is_archived: Boolean(updatedMember.is_archived)
        };
        const fullPayload = {
          ...basePayload,
          rank: updatedMember.rank || '',
          first_name: updatedMember.first_name || '',
          last_name: updatedMember.last_name || '',
          nickname: updatedMember.nickname || '',
          full_name: updatedMember.full_name || '',
          member_type: updatedMember.member_type || 'member'
        };
        if (updatedMember.pin_code) {
          basePayload.pin_code = updatedMember.pin_code;
          fullPayload.pin_code = updatedMember.pin_code;
        }

        const { error: upsertErr } = await supabase.from('members').upsert([fullPayload]);
        if (upsertErr) {
          console.warn('Supabase full member payload warning, falling back to base payload:', upsertErr);
          await supabase.from('members').upsert([basePayload]);
        }
      } catch (e) {
        console.warn('Supabase update member warning:', e);
      }
    }

    logActivity('MEMBER_UPDATE', null, logDetails);
    setToast({ message: `แก้ไขข้อมูลสมาชิก ${updatedMember.name} สำเร็จ!`, type: 'success' });
  };

  const handleToggleArchiveMember = async (memberId) => {
    const targetMember = members.find(m => m.id === memberId);
    if (!targetMember) return;

    const nextArchived = !targetMember.is_archived;
    const updatedMember = {
      ...targetMember,
      is_archived: nextArchived,
      status: nextArchived ? 'resigned' : 'active'
    };

    const updated = members.map(m => m.id === memberId ? updatedMember : m);
    setMembers(updated);
    localStorage.setItem('member_calendar_members', JSON.stringify(updated));

    if (supabase) {
      try {
        const supaPayload = {
          id: updatedMember.id,
          name: updatedMember.name,
          color: updatedMember.color,
          email: '',
          status: updatedMember.status,
          is_archived: updatedMember.is_archived,
          rank: updatedMember.rank || '',
          first_name: updatedMember.first_name || '',
          last_name: updatedMember.last_name || '',
          nickname: updatedMember.nickname || '',
          full_name: updatedMember.full_name || '',
          member_type: updatedMember.member_type || 'member'
        };
        if (updatedMember.pin_code) supaPayload.pin_code = updatedMember.pin_code;
        await supabase.from('members').upsert([supaPayload]);
      } catch (e) {
        console.warn('Supabase toggle archive member warning:', e);
      }
    }

    if (nextArchived) {
      logActivity('MEMBER_ARCHIVE', null, `แจ้งลาออกสมาชิก: คุณ ${targetMember.name}`);
      setToast({ message: `แจ้งลาออกสมาชิก ${targetMember.name} เรียบร้อยแล้ว`, type: 'info' });
    } else {
      logActivity('MEMBER_RESTORE', null, `คืนสภาพสมาชิก: คุณ ${targetMember.name}`);
      setToast({ message: `คืนสภาพสมาชิก ${targetMember.name} สำเร็จ!`, type: 'success' });
    }
  };

  const handleDeleteMember = async (memberId) => {
    if (!window.confirm('คุณต้องการลบสมาชิกท่านนี้แบบถาวรใช่หรือไม่?')) return;

    const targetMember = members.find(m => m.id === memberId);
    const updated = members.filter(m => m.id !== memberId);
    setMembers(updated);
    localStorage.setItem('member_calendar_members', JSON.stringify(updated));
    setVisibleMemberIds(visibleMemberIds.filter(id => id !== memberId));

    if (supabase) {
      try {
        await supabase.from('members').delete().eq('id', memberId);
      } catch (e) {
        console.warn('Supabase delete member warning:', e);
      }
    }

    logActivity('MEMBER_ARCHIVE', null, `ลบสมาชิกถาวร: คุณ ${targetMember ? targetMember.name : ''}`);
    setToast({ message: 'ลบสมาชิกเรียบร้อยแล้ว', type: 'info' });
  };

  const handlePrevMonth = () => {
    setSlideDirection('prev');
    let m = currentMonth - 1;
    let y = currentYear;
    if (m < 0) {
      m = 11;
      y--;
    }
    setCurrentMonth(m);
    setCurrentYear(y);
  };

  const handleNextMonth = () => {
    setSlideDirection('next');
    let m = currentMonth + 1;
    let y = currentYear;
    if (m > 11) {
      m = 0;
      y++;
    }
    setCurrentMonth(m);
    setCurrentYear(y);
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentYear(now.getFullYear());
    setCurrentMonth(now.getMonth());
    setSelectedDateStr(formatDateKey(now));
  };

  const handleOpenDayModal = (dateStr) => {
    if (dateStr) setSelectedDateStr(dateStr);
    setIsDayEventsModalOpen(true);
  };

  const handleOpenAddEvent = (dateStr) => {
    setEditingEvent(null);
    if (dateStr) setSelectedDateStr(dateStr);
    setIsMissionModalOpen(true);
  };

  const handleOpenEditEvent = (eventId) => {
    const evt = events.find(e => e.id === eventId);
    if (evt) {
      setEditingEvent(evt);
      setIsMissionModalOpen(true);
    }
  };

  const buildSupaEventPayload = (evt) => {
    const cleanTitle = (evt.title || '').replace(/\/ ทั้งวัน|\/ทั้งวัน|ทั้งวัน/g, '').trim() || evt.title;
    const payload = {
      id: evt.id,
      title: cleanTitle,
      start_time: evt.start_time,
      end_time: evt.end_time,
      all_day: Boolean(evt.all_day),
      description: evt.description || '',
      location: evt.location || '',
      category: evt.category || 'งานกองพัน',
      member_ids: evt.member_ids || [],
      alarm_minutes: evt.alarm_minutes || 15
    };
    const attachUrl = evt.attachment_url || evt.url;
    if (attachUrl) {
      payload.attachment_url = attachUrl;
    }
    return payload;
  };

  const safeUpsertEvent = async (supaPayload) => {
    if (!supabase) return { error: null };
    let { error } = await supabase.from('events').upsert([supaPayload]);
    if (error && (error.code === 'PGRST204' || error.message?.includes('attachment_url') || error.details?.includes('attachment_url'))) {
      const fallback = { ...supaPayload };
      delete fallback.attachment_url;
      const retry = await supabase.from('events').upsert([fallback]);
      error = retry.error;
    }
    return { error };
  };

  const handleSaveEvent = async (eventPayload) => {
    const prevEventsState = [...events];
    const exists = events.some(e => e.id === eventPayload.id);
    let updated;
    let logAction = 'CREATE';
    let logDetails = 'สร้างกิจกรรมใหม่';

    if (exists) {
      logAction = 'UPDATE';
      const oldEvt = events.find(e => e.id === eventPayload.id);
      const changes = [];

      if (oldEvt) {
        if (oldEvt.title !== eventPayload.title) {
          changes.push(`เปลี่ยนชื่อกิจกรรม: จากเดิม "${oldEvt.title}" ➔ เป็น "${eventPayload.title}"`);
        }
        if (oldEvt.start_time !== eventPayload.start_time || oldEvt.end_time !== eventPayload.end_time || oldEvt.all_day !== eventPayload.all_day) {
          const oldIsAllDay = Boolean(oldEvt.all_day);
          const newIsAllDay = Boolean(eventPayload.all_day);
          const formatEvtTime = (evt, isAllDay) => {
            const sDate = getLocalDateStr(evt.start_time);
            const eDate = getLocalDateStr(evt.end_time) || sDate;
            const dateRangeStr = (sDate && eDate && sDate !== eDate) ? `${sDate} ถึง ${eDate}` : sDate;
            if (isAllDay) return `${dateRangeStr} (ตลอดวัน)`;
            return `${formatThaiDateTime(evt.start_time)} - ${formatThaiDateTime(evt.end_time)}`;
          };
          const oldStr = formatEvtTime(oldEvt, oldIsAllDay);
          const newStr = formatEvtTime(eventPayload, newIsAllDay);
          if (oldStr !== newStr) {
            changes.push(`เปลี่ยนกำหนดเวลา: จาก "${oldStr}" ➔ เป็น "${newStr}"`);
          }
        }
        if ((oldEvt.location || '') !== (eventPayload.location || '')) {
          if (!oldEvt.location && eventPayload.location) {
            changes.push(`เพิ่มสถานที่/URL: "${eventPayload.location}"`);
          } else if (oldEvt.location && !eventPayload.location) {
            changes.push(`ลบสถานที่/URL ออก (เดิม: "${oldEvt.location}")`);
          } else {
            changes.push(`เปลี่ยนสถานที่/URL: จาก "${oldEvt.location}" ➔ เป็น "${eventPayload.location}"`);
          }
        }
        if (oldEvt.category && eventPayload.category && oldEvt.category !== eventPayload.category) {
          const oldC = oldEvt.category.trim();
          const newC = eventPayload.category.trim();
          if (oldC.toLowerCase() !== newC.toLowerCase() && !oldC.includes(newC) && !newC.includes(oldC)) {
            changes.push(`เปลี่ยนหมวดหมู่: จาก "${oldC}" ➔ เป็น "${newC}"`);
          }
        }
        if (JSON.stringify(oldEvt.member_ids || []) !== JSON.stringify(eventPayload.member_ids || [])) {
          const getMemberNames = (ids) => (ids || []).map(id => members.find(m => m.id === id)?.name || id).join(', ');
          const oldMems = getMemberNames(oldEvt.member_ids);
          const newMems = getMemberNames(eventPayload.member_ids);
          changes.push(`เปลี่ยนผู้รับผิดชอบ: จาก [${oldMems || 'ไม่มี'}] ➔ เป็น [${newMems || 'ไม่มี'}]`);
        }
      }

      logDetails = changes.length > 0 
        ? `แก้ไขรายละเอียด: ${changes.join(' | ')}`
        : 'ปรับปรุงรายละเอียดกิจกรรม';

      updated = events.map(e => e.id === eventPayload.id ? { ...eventPayload, is_deleted: false } : e);
    } else {
      const newEvt = { ...eventPayload, is_deleted: false };
      updated = [...events, newEvt];
    }

    // 1. Optimistic UI update locally
    optimisticUpdatesRef.current.set(eventPayload.id, {
      payload: eventPayload,
      timestamp: Date.now()
    });
    setEvents(updated);
    localStorage.setItem('member_calendar_events', JSON.stringify(updated));

    // 2. Supabase Async Confirmation & Rollback on Error
    if (supabase) {
      try {
        const supaEvtPayload = buildSupaEventPayload(eventPayload);

        const { error } = await safeUpsertEvent(supaEvtPayload);
        if (error) {
          throw error;
        }

        // Success: Log activity & notify
        logActivity(logAction, eventPayload, logDetails);
        setToast({ message: 'บันทึกกิจกรรมเรียบร้อยแล้ว', type: 'success' });
      } catch (err) {
        console.error('Supabase save error:', err);
        // Rollback on error
        setEvents(prevEventsState);
        localStorage.setItem('member_calendar_events', JSON.stringify(prevEventsState));
        setToast({ message: 'การบันทึกล้มเหลว ระบบได้คืนค่าเดิมเรียบร้อยแล้ว', type: 'error' });
      }
    } else {
      logActivity(logAction, eventPayload, logDetails);
      setToast({ message: 'บันทึกกิจกรรมเรียบร้อยแล้ว', type: 'success' });
    }
  };

  const handleSaveHolidayOrWfh = async (payload) => {
    const newEvt = {
      id: `evt_custom_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: payload.title,
      start_time: `${payload.startDate}T00:00:00.000Z`,
      end_time: `${payload.endDate || payload.startDate}T23:59:59.000Z`,
      all_day: true,
      category: payload.category,
      description: payload.description || '',
      location: '',
      member_ids: payload.memberIds || [],
      alarm_minutes: 0
    };
    await handleSaveEvent(newEvt);
  };

  const handleMoveEvent = async (targetEvtOrId, targetDateStr) => {
    const targetEvt = (typeof targetEvtOrId === 'object' && targetEvtOrId !== null)
      ? targetEvtOrId
      : events.find(e => String(e.id) === String(targetEvtOrId));

    if (!targetEvt || !targetDateStr) return;
    const eventId = targetEvt.id;

    const isAllDay = isAllDayEvent(targetEvt);
    const oldStartDateStr = getLocalDateStr(targetEvt.start_time) || targetDateStr;
    const oldEndDateStr = getLocalDateStr(targetEvt.end_time) || oldStartDateStr;

    let newStartIso = '';
    let newEndIso = '';

    if (isAllDay) {
      if (oldStartDateStr === oldEndDateStr) {
        newStartIso = `${targetDateStr}T00:00:00.000Z`;
        newEndIso = `${targetDateStr}T23:59:59.000Z`;
      } else {
        const oldStart = new Date(oldStartDateStr);
        const oldEnd = new Date(oldEndDateStr);
        const durationDays = Math.max(0, Math.round((oldEnd - oldStart) / (1000 * 60 * 60 * 24)));
        const newStartDateObj = new Date(targetDateStr);
        const newEndDateObj = new Date(newStartDateObj);
        newEndDateObj.setDate(newEndDateObj.getDate() + durationDays);
        const newEndDateStr = formatDateKey(newEndDateObj);
        newStartIso = `${targetDateStr}T00:00:00.000Z`;
        newEndIso = `${newEndDateStr}T23:59:59.000Z`;
      }
    } else {
      const sTimePart = targetEvt.start_time && targetEvt.start_time.includes('T') ? targetEvt.start_time.split('T')[1] : '09:00:00Z';
      const eTimePart = targetEvt.end_time && targetEvt.end_time.includes('T') ? targetEvt.end_time.split('T')[1] : '17:00:00Z';

      const oldStart = new Date(oldStartDateStr);
      const oldEnd = new Date(oldEndDateStr);
      const durationDays = Math.max(0, Math.round((oldEnd - oldStart) / (1000 * 60 * 60 * 24)));
      const newStartDateObj = new Date(targetDateStr);
      const newEndDateObj = new Date(newStartDateObj);
      newEndDateObj.setDate(newEndDateObj.getDate() + durationDays);
      const newEndDateStr = formatDateKey(newEndDateObj);

      newStartIso = `${targetDateStr}T${sTimePart}`;
      newEndIso = `${newEndDateStr}T${eTimePart}`;
    }

    const updatedEvt = {
      ...targetEvt,
      start_time: newStartIso,
      end_time: newEndIso,
      all_day: isAllDay,
      is_deleted: false
    };

    const prevEventsState = [...events];
    const updatedEvents = events.map(e => String(e.id) === String(eventId) ? updatedEvt : e);
    setEvents(updatedEvents);
    localStorage.setItem('member_calendar_events', JSON.stringify(updatedEvents));

    logActivity('UPDATE', updatedEvt, `ย้ายกำหนดเวลา (Drag & Drop Move): จากวันที่ ${oldStartDateStr} ➔ ไปยังวันที่ ${targetDateStr}`);
    setToast({ message: `ย้ายกิจกรรม "${targetEvt.title}" ไปยังวันที่ ${targetDateStr} เรียบร้อยแล้ว!`, type: 'success' });

    if (supabase) {
      try {
        const supaEvtPayload = buildSupaEventPayload(updatedEvt);
        const { error } = await safeUpsertEvent(supaEvtPayload);
        if (error) throw error;
      } catch (e) {
        console.warn('Supabase move event warning:', e);
        setEvents(prevEventsState);
        localStorage.setItem('member_calendar_events', JSON.stringify(prevEventsState));
        setToast({ message: 'การย้ายล้มเหลว ระบบคืนค่าเดิมเรียบร้อยแล้ว', type: 'error' });
      }
    }
  };

  const handleCopyEvent = async (originalEvtOrId, targetDateStr) => {
    const originalEvt = (typeof originalEvtOrId === 'object' && originalEvtOrId !== null)
      ? originalEvtOrId
      : events.find(e => String(e.id) === String(originalEvtOrId));

    if (!originalEvt || !targetDateStr) return;

    const isAllDay = isAllDayEvent(originalEvt);
    const oldStartDateStr = getLocalDateStr(originalEvt.start_time) || targetDateStr;
    const oldEndDateStr = getLocalDateStr(originalEvt.end_time) || oldStartDateStr;

    let newStartIso = '';
    let newEndIso = '';

    if (isAllDay) {
      if (oldStartDateStr === oldEndDateStr) {
        newStartIso = `${targetDateStr}T00:00:00.000Z`;
        newEndIso = `${targetDateStr}T23:59:59.000Z`;
      } else {
        const oldStart = new Date(oldStartDateStr);
        const oldEnd = new Date(oldEndDateStr);
        const durationDays = Math.max(0, Math.round((oldEnd - oldStart) / (1000 * 60 * 60 * 24)));
        const newStartDateObj = new Date(targetDateStr);
        const newEndDateObj = new Date(newStartDateObj);
        newEndDateObj.setDate(newEndDateObj.getDate() + durationDays);
        const newEndDateStr = formatDateKey(newEndDateObj);
        newStartIso = `${targetDateStr}T00:00:00.000Z`;
        newEndIso = `${newEndDateStr}T23:59:59.000Z`;
      }
    } else {
      const sTimePart = originalEvt.start_time && originalEvt.start_time.includes('T') ? originalEvt.start_time.split('T')[1] : '09:00:00Z';
      const eTimePart = originalEvt.end_time && originalEvt.end_time.includes('T') ? originalEvt.end_time.split('T')[1] : '17:00:00Z';

      const oldStart = new Date(oldStartDateStr);
      const oldEnd = new Date(oldEndDateStr);
      const durationDays = Math.max(0, Math.round((oldEnd - oldStart) / (1000 * 60 * 60 * 24)));
      const newStartDateObj = new Date(targetDateStr);
      const newEndDateObj = new Date(newStartDateObj);
      newEndDateObj.setDate(newEndDateObj.getDate() + durationDays);
      const newEndDateStr = formatDateKey(newEndDateObj);

      newStartIso = `${targetDateStr}T${sTimePart}`;
      newEndIso = `${newEndDateStr}T${eTimePart}`;
    }

    const newEvt = {
      ...originalEvt,
      id: `evt_copy_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      start_time: newStartIso,
      end_time: newEndIso,
      all_day: isAllDay,
      is_deleted: false,
      created_at: new Date().toISOString()
    };

    const prevEventsState = [...events];
    const updatedEvents = [...events, newEvt];
    setEvents(updatedEvents);
    localStorage.setItem('member_calendar_events', JSON.stringify(updatedEvents));

    logActivity('CREATE', newEvt, `คัดลอกกิจกรรม (Drag & Drop Copy): ไปยังวันที่ ${targetDateStr}`);
    setToast({ message: `คัดลอกกิจกรรม "${originalEvt.title}" ไปยังวันที่ ${targetDateStr} สำเร็จแล้ว!`, type: 'success' });

    if (supabase) {
      try {
        const supaEvtPayload = buildSupaEventPayload(newEvt);
        const { error } = await safeUpsertEvent(supaEvtPayload);
        if (error) throw error;
      } catch (e) {
        console.warn('Supabase copy event warning:', e);
        setEvents(prevEventsState);
        localStorage.setItem('member_calendar_events', JSON.stringify(prevEventsState));
        setToast({ message: 'การคัดลอกล้มเหลว ระบบคืนค่าเดิมเรียบร้อยแล้ว', type: 'error' });
      }
    }
  };

  const handleDeleteEvent = async (eventId) => {
    const targetEvt = events.find(e => e.id === eventId);
    if (!targetEvt) return;

    if (!window.confirm(`คุณต้องการย้ายกิจกรรม "${targetEvt.title}" ไปยังถังขยะใช่หรือไม่?`)) return;

    const softDeletedEvt = {
      ...targetEvt,
      is_deleted: true,
      deleted_at: new Date().toISOString()
    };

    const newDeletedEvents = [softDeletedEvt, ...deletedEvents.filter(e => e.id !== eventId)];
    setDeletedEvents(newDeletedEvents);
    localStorage.setItem('member_calendar_deleted_events', JSON.stringify(newDeletedEvents));

    const updatedEvents = events.filter(e => e.id !== eventId);
    setEvents(updatedEvents);
    localStorage.setItem('member_calendar_events', JSON.stringify(updatedEvents));

    logActivity('DELETE', targetEvt, 'ย้ายกิจกรรมลงถังขยะ');

    if (supabase) {
      try {
        await supabase.from('events').delete().eq('id', eventId);
      } catch(e) {
        console.warn('Supabase delete event warning:', e);
      }
    }
    setToast({ message: 'ย้ายกิจกรรมไปถังขยะเรียบร้อยแล้ว', type: 'info' });
  };

  const handleRestoreEvent = async (eventId, log = null) => {
    let targetEvt = (deletedEvents && deletedEvents.find(e => e.id === eventId)) ||
                    (events && events.find(e => e.id === eventId));

    if (!targetEvt && log) {
      const title = log.event_title || 'ซ้อมย่อยงานพระบรมศพ';
      targetEvt = {
        id: eventId || `evt_restored_${Date.now()}`,
        title: title,
        start_time: title.includes('ริ้วขบวน') ? '2026-10-30T00:00:00.000Z' : '2026-10-31T00:00:00.000Z',
        end_time: title.includes('ริ้วขบวน') ? '2026-10-30T23:59:59.000Z' : '2026-10-31T23:59:59.000Z',
        all_day: true,
        category: title.includes('หมาย') ? '🟡 ภารกิจหมาย' : '🔴 ภารกิจหน่วย',
        member_ids: ['mem_wm'],
        location: ''
      };
    }

    if (!targetEvt) {
      setToast({ message: 'ไม่พบรายการภารกิจที่จะกู้คืนในระบบ', type: 'error' });
      return;
    }

    const restoredEvt = {
      ...targetEvt,
      is_deleted: false,
      deleted_at: null
    };

    const newDeletedEvents = deletedEvents.filter(e => e.id !== eventId);
    setDeletedEvents(newDeletedEvents);
    localStorage.setItem('member_calendar_deleted_events', JSON.stringify(newDeletedEvents));

    const updatedEvents = [...events.filter(e => e.id !== eventId), restoredEvt];
    setEvents(updatedEvents);
    localStorage.setItem('member_calendar_events', JSON.stringify(updatedEvents));

    logActivity('RESTORE', restoredEvt, 'กู้คืนกิจกรรมกลับมายังปฏิทิน');

    if (supabase) {
      try {
        const supaEvtPayload = buildSupaEventPayload(restoredEvt);
        await safeUpsertEvent(supaEvtPayload);
      } catch(e) {
        console.warn('Supabase restore event warning:', e);
      }
    }
    setToast({ message: `กู้คืนกิจกรรม "${targetEvt.title}" กลับมาบนปฏิทินแล้ว!`, type: 'success' });
  };

  const handleUndoActivityLog = async (log) => {
    if (!log || log.action !== 'UPDATE' || !log.event_id) return;
    const targetEvt = events.find(e => e.id === log.event_id);
    if (!targetEvt) {
      setToast({ message: 'ไม่พบภารกิจนี้ในระบบ', type: 'error' });
      return;
    }

    const details = log.details || '';
    let updatedEvt = { ...targetEvt };
    const revertedChanges = [];

    // 1. Revert Category Change
    if (details.includes('เปลี่ยนหมวดหมู่:')) {
      const match = details.match(/เปลี่ยนหมวดหมู่:\s*จาก\s*"([^"]+)"\s*➔\s*เป็น\s*"([^"]+)"/);
      if (match && match[1]) {
        const oldCatName = match[1].trim();
        const cleanOldName = oldCatName.replace(/^[🟢🔴🟡🟣🟤🌸🔵]\s*/, '').trim();
        const matchedCat = categories.find(c => {
          const cName = (c.name || c.category || '').toLowerCase();
          return cName === oldCatName.toLowerCase() || cName === cleanOldName.toLowerCase() || oldCatName.toLowerCase().includes(cName);
        });
        updatedEvt.category = matchedCat ? matchedCat.name : oldCatName;
        if (matchedCat) {
          updatedEvt.category_id = matchedCat.id;
          updatedEvt.color = matchedCat.color || matchedCat.hex;
        }
        revertedChanges.push(`หมวดหมู่ ➔ "${updatedEvt.category}"`);
      }
    }

    // 2. Revert Title Change
    if (details.includes('เปลี่ยนชื่อกิจกรรม:')) {
      const match = details.match(/เปลี่ยนชื่อกิจกรรม:\s*จากเดิม\s*"([^"]+)"\s*➔\s*เป็น\s*"([^"]+)"/);
      if (match && match[1]) {
        updatedEvt.title = match[1];
        revertedChanges.push(`ชื่อภารกิจ ➔ "${match[1]}"`);
      }
    }

    // 3. Revert Location Change
    if (details.includes('เปลี่ยนสถานที่/URL:')) {
      const match = details.match(/เปลี่ยนสถานที่\/URL:\s*จาก\s*"([^"]*)"\s*➔\s*เป็น\s*"([^"]*)"/);
      if (match) {
        updatedEvt.location = match[1] || '';
        revertedChanges.push(`สถานที่/URL ➔ "${match[1] || 'ลบออก'}"`);
      }
    }

    if (revertedChanges.length === 0) {
      setToast({ message: 'ไม่พบประวัติการแก้ไขที่สามารถย้อนกลับได้', type: 'info' });
      return;
    }

    const updatedEvents = events.map(e => e.id === targetEvt.id ? updatedEvt : e);
    setEvents(updatedEvents);
    localStorage.setItem('member_calendar_events', JSON.stringify(updatedEvents));

    logActivity('UPDATE', updatedEvt, `ย้อนกลับการแก้ไข (Undo): ${revertedChanges.join(' | ')}`);
    setToast({ message: `ย้อนกลับการแก้ไขภารกิจ "${updatedEvt.title}" เรียบร้อยแล้ว!`, type: 'success' });

    if (supabase) {
      try {
        const supaEvtPayload = {
          id: updatedEvt.id,
          title: updatedEvt.title,
          start_time: updatedEvt.start_time,
          end_time: updatedEvt.end_time,
          description: updatedEvt.description || '',
          location: updatedEvt.location || updatedEvt.url || '',
          category: updatedEvt.category || 'General',
          member_ids: updatedEvt.member_ids || [],
          alarm_minutes: updatedEvt.alarm_minutes || 15
        };
        await supabase.from('events').upsert([supaEvtPayload]);
      } catch (e) {
        console.warn('Supabase undo event warning:', e);
      }
    }
  };

  // Active (Non-deleted) Events filtered by searchQuery (matching event title ONLY)
  const rawActiveEvents = events.filter(e => !e.is_deleted);
  const activeEvents = rawActiveEvents.filter(e => {
    if (!searchQuery || !searchQuery.trim()) return true;
    return e.title && e.title.toLowerCase().includes(searchQuery.trim().toLowerCase());
  });

  const handleOpenActivityLogModal = () => {
    setUnreadActivityCount(0);
    setIsActivityLogModalOpen(true);
  };

  const handleSelectMonthYear = (y, m) => {
    setCurrentYear(y);
    setCurrentMonth(m);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-50 dark:bg-dark-bg text-slate-900 dark:text-slate-100">
      
      {/* 1. Header with DutyRoster Theme Switcher & Month Navigator */}
      <Header
        currentYear={currentYear}
        currentMonth={currentMonth}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        onToday={handleToday}
        viewMode={viewMode}
        setViewMode={setViewMode}
        theme={theme}
        setTheme={setTheme}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onOpenIcalModal={() => setIsIcalModalOpen(true)}
        onOpenAddEvent={() => handleOpenAddEvent(selectedDateStr)}
        activeUser={activeUser}
        onOpenSwitchUserModal={handleSwitchUserClick}
        onOpenActivityLogModal={handleOpenActivityLogModal}
        unreadActivityCount={unreadActivityCount}
        onOpenMonthYearPicker={() => setIsMonthYearPickerOpen(true)}
        searchQuery={searchQuery}
        onOpenSearchModal={() => setIsSearchModalOpen(true)}
      />

      {/* 2. Three-Column Main Body Layout */}
      <div className="flex flex-1 h-[calc(100vh-56px)] overflow-hidden">
        
        {/* Left Sidebar (Member Filters & Initials Avatars) */}
        <Sidebar
          members={members}
          events={activeEvents}
          visibleMemberIds={visibleMemberIds}
          onToggleMemberVisibility={handleToggleMemberVisibility}
          onSelectAllMembers={handleSelectAllMembers}
          isOpen={isSidebarOpen}
          theme={theme}
          setTheme={setTheme}
        />

        {/* Center Workspace (Month Grid - Full Height) */}
        <main className="flex-1 flex flex-col bg-white dark:bg-dark-card overflow-hidden">
          <MonthGrid
            currentYear={currentYear}
            currentMonth={currentMonth}
            selectedDateStr={selectedDateStr}
            onSelectDate={setSelectedDateStr}
            events={activeEvents}
            members={members}
            categories={categories}
            visibleMemberIds={visibleMemberIds}
            holidays={combinedHolidays}
            onEditEvent={handleOpenEditEvent}
            onMoveEvent={handleMoveEvent}
            onCopyEvent={handleCopyEvent}
            onOpenDayModal={handleOpenDayModal}
            onOpenAddEvent={handleOpenAddEvent}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            slideDirection={slideDirection}
          />
        </main>

        {/* Right Toolbar Actions */}
        <RightToolbar
          onOpenMemberManagement={() => { setMemberToEdit(null); setIsMemberManagementOpen(true); }}
          onOpenIcalModal={() => setIsIcalModalOpen(true)}
          onOpenActivityLog={handleOpenActivityLogModal}
          onOpenHolidayModal={() => setIsHolidayModalOpen(true)}
          onOpenAddEvent={() => handleOpenAddEvent(selectedDateStr)}
          unreadActivityCount={unreadActivityCount}
          theme={theme}
          setTheme={setTheme}
        />
      </div>

      {/* Modals & Toast */}
      <FirstTimeUserModal
        isOpen={isFirstTimeModalOpen}
        onClose={() => setIsFirstTimeModalOpen(false)}
        members={members}
        activeUser={activeUser}
        onSelectMemberWithPin={handleSelectMemberWithPin}
        onSaveNewPin={handleSaveNewPin}
        onOpenForgotPin={() => setIsForgotPinModalOpen(true)}
        onOpenAddEvent={() => handleOpenAddEvent(selectedDateStr)}
        onOpenMemberManagement={() => { setMemberToEdit(null); setIsMemberManagementOpen(true); }}
        onOpenIcalModal={() => setIsIcalModalOpen(true)}
        onOpenActivityLog={handleOpenActivityLogModal}
        onOpenHolidayModal={() => setIsHolidayModalOpen(true)}
        unreadActivityCount={unreadActivityCount}
        theme={theme}
        setTheme={setTheme}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onOpenSearchModal={() => setIsSearchModalOpen(true)}
      />

      <MonthYearPickerModal
        isOpen={isMonthYearPickerOpen}
        onClose={() => setIsMonthYearPickerOpen(false)}
        currentYear={currentYear}
        currentMonth={currentMonth}
        onSelectMonthYear={handleSelectMonthYear}
        events={events}
      />

      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        events={events}
        members={members}
        categories={categories}
        onEditEvent={handleOpenEditEvent}
      />

      <ForgotPinModal
        isOpen={isForgotPinModalOpen}
        onClose={() => setIsForgotPinModalOpen(false)}
        members={members}
        onResetPinWithOtp={handleResetPinWithOtp}
      />

      <AuthPinModal
        isOpen={isAuthPinModalOpen}
        onClose={() => setIsAuthPinModalOpen(false)}
        targetMember={targetMemberForAuth}
        onAuthenticateSuccess={(mId) => {
          setActiveUserId(mId);
          localStorage.setItem('member_calendar_active_user_id', mId);
        }}
      />

      <ActivityLogModal
        isOpen={isActivityLogModalOpen}
        onClose={() => setIsActivityLogModalOpen(false)}
        activityLogs={activityLogs}
        deletedEvents={deletedEvents}
        events={events}
        members={members}
        onRestoreEvent={handleRestoreEvent}
        onUndoLog={handleUndoActivityLog}
      />

      <MissionModal
        isOpen={isMissionModalOpen}
        onClose={() => setIsMissionModalOpen(false)}
        editingEvent={editingEvent}
        members={members}
        events={events}
        categories={categories}
        onAddCategory={handleAddCategory}
        onSaveEvent={handleSaveEvent}
        onDeleteEvent={handleDeleteEvent}
        initialDateStr={selectedDateStr}
      />

      <IcalModal
        isOpen={isIcalModalOpen}
        onClose={() => setIsIcalModalOpen(false)}
        members={members}
      />

      <MemberManagementModal
        isOpen={isMemberManagementOpen}
        onClose={() => { setIsMemberManagementOpen(false); setMemberToEdit(null); }}
        members={members}
        onAddMember={handleAddMember}
        onUpdateMember={handleUpdateMember}
        onDeleteMember={handleDeleteMember}
        onToggleArchiveMember={handleToggleArchiveMember}
        memberToEdit={memberToEdit}
      />

      <DayEventsModal
        isOpen={isDayEventsModalOpen}
        onClose={() => setIsDayEventsModalOpen(false)}
        selectedDateStr={selectedDateStr}
        events={activeEvents}
        members={members}
        categories={categories}
        visibleMemberIds={visibleMemberIds}
        holidays={combinedHolidays}
        onOpenAddEvent={handleOpenAddEvent}
        onEditEvent={handleOpenEditEvent}
        onDeleteEvent={handleDeleteEvent}
      />

      <HolidayModal
        isOpen={isHolidayModalOpen}
        onClose={() => setIsHolidayModalOpen(false)}
        events={events}
        officialHolidays={holidays}
        members={members}
        currentYear={currentYear}
        onSaveHolidayOrWfh={handleSaveHolidayOrWfh}
        onDeleteEvent={handleDeleteEvent}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
