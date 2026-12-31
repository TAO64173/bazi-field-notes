/* BaZi Field Notes — deterministic Four Pillars calculator.
 Chart calculation runs entirely in the browser; birth details are never
 uploaded or stored. The only network calls are anonymous aggregate event
 counts (button clicks / pageviews, no personal fields) — see trackEvent.
 Conventions: year changes at Li Chun; month changes at Jie solar terms
 (solar longitude computed astronomically); day boundary 23:00 by default;
 historical time zone/DST via Intl; optional true solar time correction. */
'use strict';

/* TODO(parent): fill in real values from the existing CDL Supabase project
 before deploying. The anon key is public-safe ONLY with the insert-only
 RLS policy in ../supabase-bazi-events.sql applied. Until filled, events
 are silently skipped. */
var SUPABASE_URL = 'https://drynemkwzojppgddgxcu.supabase.co';
var SUPABASE_ANON_KEY = 'sb_publishable_tpkBo5oGcapgdWiI0GVVWw_EHBeKFQB';

/* Anonymous aggregate share-rate counting. Sends only the event name;
 no IP is stored server-side by us, no birth data, no identifiers,
 no cookies. Fire-and-forget: failure is silent and never blocks UI. */
function trackEvent(event) {
 try {
 if (typeof fetch === 'undefined') return;
 if (!SUPABASE_URL || SUPABASE_URL.indexOf('PLACEHOLDER') === 0) return;
 if (!SUPABASE_ANON_KEY || SUPABASE_ANON_KEY.indexOf('PLACEHOLDER') === 0) return;
 fetch(SUPABASE_URL + '/rest/v1/bazi_events', {
 method: 'POST',
 headers: {
 'apikey': SUPABASE_ANON_KEY,
 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
 'Content-Type': 'application/json',
 'Prefer': 'return=minimal'
 },
 body: JSON.stringify({ event: event }),
 keepalive: true
 }).catch(function () {});
 } catch (e) { /* counting must never break the tool */ }
}

var STEMS = [
 { zh: '甲', pinyin: 'Jia', element: 0, yang: true },
 { zh: '乙', pinyin: 'Yi', element: 0, yang: false },
 { zh: '丙', pinyin: 'Bing', element: 1, yang: true },
 { zh: '丁', pinyin: 'Ding', element: 1, yang: false },
 { zh: '戊', pinyin: 'Wu', element: 2, yang: true },
 { zh: '己', pinyin: 'Ji', element: 2, yang: false },
 { zh: '庚', pinyin: 'Geng', element: 3, yang: true },
 { zh: '辛', pinyin: 'Xin', element: 3, yang: false },
 { zh: '壬', pinyin: 'Ren', element: 4, yang: true },
 { zh: '癸', pinyin: 'Gui', element: 4, yang: false }
];
var BRANCHES = [
 { zh: '子', pinyin: 'Zi', animal: 'Rat', element: 4, hidden: [9] },
 { zh: '丑', pinyin: 'Chou', animal: 'Ox', element: 2, hidden: [5, 9, 7] },
 { zh: '寅', pinyin: 'Yin', animal: 'Tiger', element: 0, hidden: [0, 2, 4] },
 { zh: '卯', pinyin: 'Mao', animal: 'Rabbit', element: 0, hidden: [1] },
 { zh: '辰', pinyin: 'Chen', animal: 'Dragon', element: 2, hidden: [4, 1, 9] },
 { zh: '巳', pinyin: 'Si', animal: 'Snake', element: 1, hidden: [2, 6, 4] },
 { zh: '午', pinyin: 'Wu', animal: 'Horse', element: 1, hidden: [3, 5] },
 { zh: '未', pinyin: 'Wei', animal: 'Goat', element: 2, hidden: [5, 3, 1] },
 { zh: '申', pinyin: 'Shen', animal: 'Monkey', element: 3, hidden: [6, 8, 4] },
 { zh: '酉', pinyin: 'You', animal: 'Rooster', element: 3, hidden: [7] },
 { zh: '戌', pinyin: 'Xu', animal: 'Dog', element: 2, hidden: [4, 7, 3] },
 { zh: '亥', pinyin: 'Hai', animal: 'Pig', element: 4, hidden: [8, 0] }
];
var ELEMENTS = [
 { en: 'Wood', zh: '木', pinyin: 'Mu' },
 { en: 'Fire', zh: '火', pinyin: 'Huo' },
 { en: 'Earth', zh: '土', pinyin: 'Tu' },
 { en: 'Metal', zh: '金', pinyin: 'Jin' },
 { en: 'Water', zh: '水', pinyin: 'Shui' }
];
var JIE_TERMS = [
 { longitude: 315, zh: '立春', pinyin: 'Li Chun', en: 'Start of Spring', monthBranch: 2 },
 { longitude: 345, zh: '惊蛰', pinyin: 'Jing Zhe', en: 'Awakening of Insects', monthBranch: 3 },
 { longitude: 15, zh: '清明', pinyin: 'Qing Ming', en: 'Pure Brightness', monthBranch: 4 },
 { longitude: 45, zh: '立夏', pinyin: 'Li Xia', en: 'Start of Summer', monthBranch: 5 },
 { longitude: 75, zh: '芒种', pinyin: 'Mang Zhong', en: 'Grain in Ear', monthBranch: 6 },
 { longitude: 105, zh: '小暑', pinyin: 'Xiao Shu', en: 'Minor Heat', monthBranch: 7 },
 { longitude: 135, zh: '立秋', pinyin: 'Li Qiu', en: 'Start of Autumn', monthBranch: 8 },
 { longitude: 165, zh: '白露', pinyin: 'Bai Lu', en: 'White Dew', monthBranch: 9 },
 { longitude: 195, zh: '寒露', pinyin: 'Han Lu', en: 'Cold Dew', monthBranch: 10 },
 { longitude: 225, zh: '立冬', pinyin: 'Li Dong', en: 'Start of Winter', monthBranch: 11 },
 { longitude: 255, zh: '大雪', pinyin: 'Da Xue', en: 'Major Snow', monthBranch: 0 },
 { longitude: 285, zh: '小寒', pinyin: 'Xiao Han', en: 'Minor Cold', monthBranch: 1 }
];

var CITIES = [
 // North America
 { name: 'New York, USA', lon: -73.99, tz: 'America/New_York' },
 { name: 'Toronto, Canada', lon: -79.38, tz: 'America/Toronto' },
 { name: 'Chicago, USA', lon: -87.63, tz: 'America/Chicago' },
 { name: 'Houston, USA', lon: -95.37, tz: 'America/Chicago' },
 { name: 'Denver, USA', lon: -104.99, tz: 'America/Denver' },
 { name: 'Los Angeles, USA', lon: -118.24, tz: 'America/Los_Angeles' },
 { name: 'San Francisco, USA', lon: -122.42, tz: 'America/Los_Angeles' },
 { name: 'Seattle, USA', lon: -122.33, tz: 'America/Los_Angeles' },
 { name: 'Vancouver, Canada', lon: -123.12, tz: 'America/Vancouver' },
 { name: 'Mexico City, Mexico', lon: -99.13, tz: 'America/Mexico_City' },
 // Europe
 { name: 'London, UK', lon: -0.13, tz: 'Europe/London' },
 { name: 'Dublin, Ireland', lon: -6.26, tz: 'Europe/Dublin' },
 { name: 'Paris, France', lon: 2.35, tz: 'Europe/Paris' },
 { name: 'Amsterdam, Netherlands', lon: 4.90, tz: 'Europe/Amsterdam' },
 { name: 'Berlin, Germany', lon: 13.40, tz: 'Europe/Berlin' },
 { name: 'Madrid, Spain', lon: -3.70, tz: 'Europe/Madrid' },
 { name: 'Rome, Italy', lon: 12.50, tz: 'Europe/Rome' },
 { name: 'Stockholm, Sweden', lon: 18.07, tz: 'Europe/Stockholm' },
 { name: 'Warsaw, Poland', lon: 21.01, tz: 'Europe/Warsaw' },
 { name: 'Athens, Greece', lon: 23.73, tz: 'Europe/Athens' },
 // Australia / New Zealand
 { name: 'Sydney, Australia', lon: 151.21, tz: 'Australia/Sydney' },
 { name: 'Melbourne, Australia', lon: 144.96, tz: 'Australia/Melbourne' },
 { name: 'Brisbane, Australia', lon: 153.03, tz: 'Australia/Brisbane' },
 { name: 'Perth, Australia', lon: 115.86, tz: 'Australia/Perth' },
 { name: 'Adelaide, Australia', lon: 138.60, tz: 'Australia/Adelaide' },
 { name: 'Auckland, New Zealand', lon: 174.76, tz: 'Pacific/Auckland' },
 // Reference (for checking against Chinese almanacs)
 { name: 'Beijing, China (reference)', lon: 116.40, tz: 'Asia/Shanghai' }
];

function mod(n, m) { return ((n % m) + m) % m; }
function rad(deg) { return deg * Math.PI / 180; }

/* Apparent solar longitude (degrees, 0-360), low-precision Meeus formula.
 Accuracy roughly 0.01 degree, i.e. solar-term instants within ~15 minutes. */
function solarLongitude(utcMs) {
 var jd = utcMs / 86400000 + 2440587.5;
 var t = (jd - 2451545.0) / 36525;
 var l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
 var m = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
 var c = (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(rad(m))
 + (0.019993 - 0.000101 * t) * Math.sin(rad(2 * m))
 + 0.000289 * Math.sin(rad(3 * m));
 var trueLong = l0 + c;
 var omega = 125.04 - 1934.136 * t;
 var apparent = trueLong - 0.00569 - 0.00478 * Math.sin(rad(omega));
 return mod(apparent, 360);
}

/* Signed angular distance from target longitude, in (-180, 180]. */
function longitudeDiff(utcMs, target) {
 var d = mod(solarLongitude(utcMs) - target, 360);
 return d > 180 ? d - 360 : d;
}

/* Find instant near approxMs when solar longitude equals target (bisection). */
function solarTermInstant(target, approxMs) {
 var lo = approxMs - 20 * 86400000, hi = approxMs + 20 * 86400000;
 // Ensure bracket: diff(lo) < 0 < diff(hi); widen if needed.
 var guard = 0;
 while (longitudeDiff(lo, target) > 0 && guard++ < 6) lo -= 10 * 86400000;
 guard = 0;
 while (longitudeDiff(hi, target) < 0 && guard++ < 6) hi += 10 * 86400000;
 for (var i = 0; i < 60; i++) {
 var mid = (lo + hi) / 2;
 if (longitudeDiff(mid, target) < 0) lo = mid; else hi = mid;
 }
 return (lo + hi) / 2;
}

function equationOfTimeMinutes(dateUtcMs) {
 var d = new Date(dateUtcMs);
 var start = Date.UTC(d.getUTCFullYear(), 0, 0);
 var n = Math.floor((dateUtcMs - start) / 86400000);
 var b = rad(360 / 365 * (n - 81));
 return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

/* Offset (minutes east of UTC) of an IANA zone at a UTC instant, via Intl. */
function tzOffsetMinutes(tz, utcMs) {
 var dtf = new Intl.DateTimeFormat('en-US', {
 timeZone: tz, hour12: false,
 year: 'numeric', month: '2-digit', day: '2-digit',
 hour: '2-digit', minute: '2-digit', second: '2-digit'
 });
 var parts = {};
 dtf.formatToParts(new Date(utcMs)).forEach(function (p) { parts[p.type] = p.value; });
 var asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day,
 (+parts.hour) % 24, +parts.minute, +parts.second);
 return Math.round((asUtc - utcMs) / 60000);
}

/* Convert wall-clock time in tz to UTC ms (iterative; handles DST/history). */
function wallTimeToUtc(tz, y, mo, d, h, mi) {
 var guess = Date.UTC(y, mo - 1, d, h, mi);
 for (var i = 0; i < 3; i++) {
 var offset = tzOffsetMinutes(tz, guess);
 var next = Date.UTC(y, mo - 1, d, h, mi) - offset * 60000;
 if (next === guess) break;
 guess = next;
 }
 return guess;
}

function julianDayNumber(y, mo, d) {
 var a = Math.floor((14 - mo) / 12);
 var y2 = y + 4800 - a;
 var m2 = mo + 12 * a - 3;
 return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2
 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
}

function tenGod(dayStem, otherStem) {
 var dm = STEMS[dayStem], o = STEMS[otherStem];
 var samePolarity = dm.yang === o.yang;
 if (o.element === dm.element) return samePolarity
 ? { zh: '比肩', pinyin: 'Bi Jian', en: 'Friend' }
 : { zh: '劫财', pinyin: 'Jie Cai', en: 'Rob Wealth' };
 if (mod(dm.element + 1, 5) === o.element) return samePolarity
 ? { zh: '食神', pinyin: 'Shi Shen', en: 'Eating God' }
 : { zh: '伤官', pinyin: 'Shang Guan', en: 'Hurting Officer' };
 if (mod(dm.element + 2, 5) === o.element) return samePolarity
 ? { zh: '偏财', pinyin: 'Pian Cai', en: 'Indirect Wealth' }
 : { zh: '正财', pinyin: 'Zheng Cai', en: 'Direct Wealth' };
 if (mod(o.element + 2, 5) === dm.element) return samePolarity
 ? { zh: '七杀', pinyin: 'Qi Sha', en: 'Seven Killings' }
 : { zh: '正官', pinyin: 'Zheng Guan', en: 'Direct Officer' };
 return samePolarity
 ? { zh: '偏印', pinyin: 'Pian Yin', en: 'Indirect Resource' }
 : { zh: '正印', pinyin: 'Zheng Yin', en: 'Direct Resource' };
}

function pillar(stem, branch) {
 return {
 stem: stem, branch: branch,
 zh: STEMS[stem].zh + BRANCHES[branch].zh,
 pinyin: STEMS[stem].pinyin + ' ' + BRANCHES[branch].pinyin,
 stemInfo: STEMS[stem], branchInfo: BRANCHES[branch]
 };
}

/*
 computeChart({
 year, month, day, hour (0-23 or null), minute,
 longitude, timeZone, gender: 'female'|'male'|null,
 trueSolarTime: bool (default true), dayBoundary: '23'|'0' (default '23')
 })
*/
function computeChart(input) {
 var hourKnown = input.hour !== null && input.hour !== undefined && input.hour !== '';
 var h = hourKnown ? +input.hour : 12;
 var mi = hourKnown ? (+input.minute || 0) : 0;
 var useTrueSolar = input.trueSolarTime !== false;
 var dayBoundary = input.dayBoundary === '0' ? 0 : 23;

 var utcMs = wallTimeToUtc(input.timeZone, input.year, input.month, input.day, h, mi);
 var wallMs = Date.UTC(input.year, input.month - 1, input.day, h, mi);

 var eot = equationOfTimeMinutes(utcMs);
 var solarLocalMs = utcMs + input.longitude * 4 * 60000 + eot * 60000;
 var correctionMinutes = Math.round((solarLocalMs - wallMs) / 60000);
 var localMs = useTrueSolar ? solarLocalMs : wallMs;
 var local = new Date(localMs);

 // Year pillar: changes at Li Chun (solar longitude 315) of the civil year.
 var liChunMs = solarTermInstant(315, Date.UTC(input.year, 1, 4));
 var baziYear = utcMs < liChunMs ? input.year - 1 : input.year;
 var yearStem = mod(baziYear - 4, 10);
 var yearBranch = mod(baziYear - 4, 12);

 // Month pillar: sector of solar longitude from 315, 30 degrees each.
 var lon = solarLongitude(utcMs);
 var monthIndex = Math.floor(mod(lon - 315, 360) / 30); // 0 = Yin month
 var monthBranch = mod(2 + monthIndex, 12);
 var yinMonthStem = mod(mod(yearStem, 5) * 2 + 2, 10);
 var monthStem = mod(yinMonthStem + monthIndex, 10);
 var currentJie = JIE_TERMS[monthIndex];

 // Day pillar from local (corrected) date, honoring day boundary.
 var dy = local.getUTCFullYear(), dmo = local.getUTCMonth() + 1, dd = local.getUTCDate();
 var localHour = local.getUTCHours(), localMinute = local.getUTCMinutes();
 if (dayBoundary === 23 && hourKnown && localHour >= 23) {
 var next = new Date(Date.UTC(dy, dmo - 1, dd + 1));
 dy = next.getUTCFullYear(); dmo = next.getUTCMonth() + 1; dd = next.getUTCDate();
 }
 var dayIndex = mod(julianDayNumber(dy, dmo, dd) + 49, 60); // 2000-01-01 = Wu Wu (54)
 var dayStem = mod(dayIndex, 10);
 var dayBranch = mod(dayIndex, 12);

 // Hour pillar.
 var hourPillar = null, hourBranch = null;
 if (hourKnown) {
 hourBranch = Math.floor(mod(localHour + 1, 24) / 2);
 var ziHourStem = mod(mod(dayStem, 5) * 2, 10);
 hourPillar = pillar(mod(ziHourStem + hourBranch, 10), hourBranch);
 }

 var pillars = {
 year: pillar(yearStem, yearBranch),
 month: pillar(monthStem, monthBranch),
 day: pillar(dayStem, dayBranch),
 hour: hourPillar
 };

 // Five Elements counts: visible (stems + branch main element) and hidden stems.
 var visible = [0, 0, 0, 0, 0], hidden = [0, 0, 0, 0, 0];
 ['year', 'month', 'day', 'hour'].forEach(function (k) {
 var p = pillars[k];
 if (!p) return;
 visible[p.stemInfo.element]++;
 visible[p.branchInfo.element]++;
 p.branchInfo.hidden.forEach(function (s) { hidden[STEMS[s].element]++; });
 });

 // Ten Gods for each stem (day stem is the Day Master itself).
 var tenGods = {};
 ['year', 'month', 'hour'].forEach(function (k) {
 tenGods[k] = pillars[k] ? tenGod(dayStem, pillars[k].stem) : null;
 });

 // Luck Pillars (Da Yun).
 var luck = null;
 if (input.gender === 'male' || input.gender === 'female') {
 var yangYear = STEMS[yearStem].yang;
 var forward = (yangYear && input.gender === 'male') || (!yangYear && input.gender === 'female');
 var jieMs;
 if (forward) {
 var nextTerm = JIE_TERMS[mod(monthIndex + 1, 12)];
 jieMs = solarTermInstant(nextTerm.longitude, utcMs + 15 * 86400000);
 if (jieMs <= utcMs) jieMs = solarTermInstant(nextTerm.longitude, utcMs + 40 * 86400000);
 } else {
 jieMs = solarTermInstant(currentJie.longitude, utcMs - 15 * 86400000);
 if (jieMs >= utcMs) jieMs = solarTermInstant(currentJie.longitude, utcMs - 40 * 86400000);
 }
 var daysToJie = Math.abs(jieMs - utcMs) / 86400000;
 var startAge = daysToJie / 3; // traditional rule: 3 days = 1 year
 var monthPillarIndex = null;
 for (var i = 0; i < 60; i++) {
 if (mod(i, 10) === monthStem && mod(i, 12) === monthBranch) { monthPillarIndex = i; break; }
 }
 var luckPillars = [];
 for (var j = 1; j <= 4; j++) {
 var idx = mod(monthPillarIndex + (forward ? j : -j), 60);
 luckPillars.push({
 pillar: pillar(mod(idx, 10), mod(idx, 12)),
 fromAge: Math.round((startAge + (j - 1) * 10) * 10) / 10,
 toAge: Math.round((startAge + j * 10) * 10) / 10
 });
 }
 luck = {
 forward: forward,
 directionRule: (yangYear ? 'Yang' : 'Yin') + ' year stem + ' + input.gender +
 ' → ' + (forward ? 'forward' : 'backward') + ' through the month pillars',
 daysToJie: Math.round(daysToJie * 10) / 10,
 startAge: Math.round(startAge * 10) / 10,
 pillars: luckPillars
 };
 }

 return {
 pillars: pillars,
 dayMaster: STEMS[dayStem],
 dayMasterIndex: dayStem,
 baziYear: baziYear,
 solarLongitude: Math.round(lon * 100) / 100,
 currentJie: currentJie,
 elementsVisible: visible,
 elementsHidden: hidden,
 tenGods: tenGods,
 luck: luck,
 hourKnown: hourKnown,
 conventions: {
 yearBoundary: 'Li Chun, solar longitude 315°',
 monthBoundary: 'Jie solar terms, computed from solar longitude',
 dayBoundary: dayBoundary === 23 ? '23:00' : 'midnight',
 trueSolarTime: useTrueSolar,
 correctionMinutes: useTrueSolar ? correctionMinutes : 0,
 equationOfTimeMinutes: Math.round(eot * 10) / 10,
 timeZone: input.timeZone,
 longitude: input.longitude,
 localTimeUsed: localHour + ':' + String(localMinute).padStart(2, '0') +
 (useTrueSolar ? ' true solar time' : ' clock time')
 }
 };
}

/* Day Master only, from a birth date (23:00 edge flagged separately). */
function dayMasterForDate(year, month, day) {
 var idx = mod(julianDayNumber(year, month, day) + 49, 60);
 return { stemIndex: mod(idx, 10), branchIndex: mod(idx, 12), stem: STEMS[mod(idx, 10)] };
}

/* Western Sun sign from month/day (tropical zodiac, conventional cusp dates). */
var WESTERN_SIGNS = [
 { name: 'Capricorn', from: [1, 1], trait: 'the quietly ambitious one' },
 { name: 'Aquarius', from: [1, 20], trait: 'the friendly alien' },
 { name: 'Pisces', from: [2, 19], trait: 'the soft-focus dreamer' },
 { name: 'Aries', from: [3, 21], trait: 'the human starter pistol' },
 { name: 'Taurus', from: [4, 20], trait: 'the immovable snack enthusiast' },
 { name: 'Gemini', from: [5, 21], trait: 'the two-tab browser' },
 { name: 'Cancer', from: [6, 21], trait: 'the home-base guardian' },
 { name: 'Leo', from: [7, 23], trait: 'the main character' },
 { name: 'Virgo', from: [8, 23], trait: 'the systems editor' },
 { name: 'Libra', from: [9, 23], trait: 'the harmony negotiator' },
 { name: 'Scorpio', from: [10, 23], trait: 'the velvet vault' },
 { name: 'Sagittarius', from: [11, 22], trait: 'the horizon chaser' },
 { name: 'Capricorn', from: [12, 22], trait: 'the quietly ambitious one' }
];
function westernSign(month, day) {
 var sign = WESTERN_SIGNS[0];
 WESTERN_SIGNS.forEach(function (s) {
 if (month > s.from[0] || (month === s.from[0] && day >= s.from[1])) sign = s;
 });
 return sign;
}

/* 30-second identity from birth date alone. Noon UTC, no city: the year
 pillar follows Li Chun, so Jan/early-Feb births may differ from Lunar
 New Year animal charts; the card states this. */
function identityForDate(year, month, day) {
 var chart = computeChart({
 year: year, month: month, day: day, hour: 12, minute: 0,
 longitude: 0, timeZone: 'UTC', gender: null,
 trueSolarTime: false, dayBoundary: '23'
 });
 var yp = chart.pillars.year, dm = chart.dayMaster;
 return {
 western: westernSign(month, day),
 animal: yp.branchInfo.animal,
 animalZh: yp.branchInfo.zh,
 branchIndex: yp.branch,
 yearElement: ELEMENTS[yp.stemInfo.element].en,
 yearPillarZh: yp.zh,
 dayMaster: dm,
 dayMasterIndex: chart.dayMasterIndex,
 dayMasterLabel: (dm.yang ? 'Yang' : 'Yin') + ' ' + ELEMENTS[dm.element].en,
 baziYear: chart.baziYear
 };
}

var TRINE_GROUPS = [[0, 4, 8], [1, 5, 9], [2, 6, 10], [3, 7, 11]];
var SIX_HARMONY = [[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];
function animalRelation(a, b) {
 if (a === b) return 'same';
 for (var k = 0; k < SIX_HARMONY.length; k++) {
 if (SIX_HARMONY[k].indexOf(a) >= 0 && SIX_HARMONY[k].indexOf(b) >= 0) return 'harmony';
 }
 if (mod(a - b, 12) === 6) return 'clash';
 for (var i = 0; i < TRINE_GROUPS.length; i++) {
 if (TRINE_GROUPS[i].indexOf(a) >= 0 && TRINE_GROUPS[i].indexOf(b) >= 0) return 'trine';
 }
 return 'neutral';
}
function elementRelation(a, b) {
 // Returns relation of element a to element b in the generating/controlling cycles.
 if (a === b) return 'same';
 if (mod(a + 1, 5) === b) return 'feeds';
 if (mod(b + 1, 5) === a) return 'fed-by';
 if (mod(a + 2, 5) === b) return 'controls';
 return 'controlled-by';
}

/* Compatibility teaser from two identities (or inviter animal/Day Master).
 Entertainment framing, deliberately score-free. */
function compatibilityTeaser(a, b) {
 var ar = animalRelation(a.branchIndex, b.branchIndex);
 var er = elementRelation(a.dayMaster.element, b.dayMaster.element);
 var animalLine = {
 'same': 'Same animal, double the ' + a.animal + ' energy — you will either finish each other\'s sentences or compete for the same chair.',
 'harmony': a.animal + ' and ' + b.animal + ' are a traditional six-harmony pair (Liu He) — the old books pair you up on purpose.',
 'trine': a.animal + ' and ' + b.animal + ' sit in the same traditional harmony triangle (San He) — the old books call this an easy alliance.',
 'clash': a.animal + ' and ' + b.animal + ' sit opposite each other on the branch wheel (Xiang Chong) — sparks, honesty, and absolutely no boring dinners.',
 'neutral': a.animal + ' and ' + b.animal + ' are neither traditional allies nor opposites — the dynamic gets written by the two of you, not the calendar.'
 }[ar];
 var elA = ELEMENTS[a.dayMaster.element].en, elB = ELEMENTS[b.dayMaster.element].en;
 var elementLine = {
 'same': 'Both Day Masters run on ' + elA + ' — same fuel, same blind spots, mutual recognition on sight.',
 'feeds': 'In the generating cycle (Xiang Sheng), ' + elA + ' feeds ' + elB + ' — one of you tends to refuel the other just by showing up.',
 'fed-by': 'In the generating cycle (Xiang Sheng), ' + elB + ' feeds ' + elA + ' — support tends to flow one way until you rebalance it on purpose.',
 'controls': elA + ' traditionally checks ' + elB + ' in the controlling cycle (Xiang Ke) — useful friction, as long as it stays seasoning and not the whole dish.',
 'controlled-by': elB + ' traditionally checks ' + elA + ' in the controlling cycle (Xiang Ke) — one of you is the editor, the other is the draft. Rotate roles.'
 }[er];
 var verdicts = {
 'same': 'Verdict: mirror dynamic. Fun, familiar, occasionally a feedback loop.',
 'harmony': 'Verdict: classic pairing. The ancestors ship it.',
 'trine': 'Verdict: natural allies. The group chat approves.',
 'clash': 'Verdict: spicy dynamic. High chemistry, bring a referee for board games.',
 'neutral': 'Verdict: open dynamic. No script — which is its own kind of luck.'
 };
 var pairKey = [elA, elB].sort().join('+');
 var pairingNames = {
 'Wood+Wood': 'Two Trees, One Forest', 'Fire+Wood': 'Kindling & the Hearth',
 'Earth+Wood': 'Roots in Good Soil', 'Metal+Wood': 'The Pruned Garden',
 'Water+Wood': 'Rain on Young Leaves', 'Fire+Fire': 'Two Lanterns',
 'Earth+Fire': 'Ashes to Garden', 'Fire+Metal': 'Forge & Blade',
 'Fire+Water': 'Steam', 'Earth+Earth': 'Two Hills',
 'Earth+Metal': 'Ore in the Mountain', 'Earth+Water': 'Riverbanks',
 'Metal+Metal': 'Two Bells', 'Metal+Water': 'Spring from Stone',
 'Water+Water': 'Two Rivers'
 };
 var pairingStories = {
 'same': elA + ' meets ' + elB + ': instant recognition, shared blind spots included.',
 'feeds': elA + ' feeds ' + elB + ': one refuels, the other glows — notice who does which.',
 'fed-by': elB + ' feeds ' + elA + ': support flows one way until you rebalance it on purpose.',
 'controls': elA + ' checks ' + elB + ': editor meets draft; rotate who holds the red pen.',
 'controlled-by': elB + ' checks ' + elA + ': useful friction, as long as it stays seasoning.'
 };
 return { animalRelation: ar, elementRelation: er, animalLine: animalLine,
 elementLine: elementLine, verdict: verdicts[ar],
 pairingName: pairingNames[pairKey], pairingStory: pairingStories[er] };
}

var BaZi = {
 STEMS: STEMS, BRANCHES: BRANCHES, ELEMENTS: ELEMENTS, CITIES: CITIES,
 computeChart: computeChart, dayMasterForDate: dayMasterForDate,
 solarLongitude: solarLongitude, tenGod: tenGod,
 westernSign: westernSign, identityForDate: identityForDate,
 compatibilityTeaser: compatibilityTeaser
};
if (typeof module !== 'undefined' && module.exports) module.exports = BaZi;

/* ---------------- Browser UI (skipped under Node) ---------------- */
if (typeof document !== 'undefined') {
 document.addEventListener('DOMContentLoaded', function () {
 var pagePath = window.location.pathname;
 if (pagePath === '/' || /\/index\.html$/.test(pagePath)) trackEvent('pageview_home');
 if (/\/compatibility\.html$/.test(pagePath)) {
 trackEvent('pageview_compat');
 var arrivalParams = new URLSearchParams(window.location.search);
 if (arrivalParams.get('fromAnimal') && arrivalParams.get('fromDM') !== null) {
 trackEvent('invite_arrival');
 }
 }
 var rankingCopyBtn = document.querySelector('[data-copy-ranking]');
 if (rankingCopyBtn) {
 rankingCopyBtn.addEventListener('click', function () {
 var text = '2027 Fire Goat year, all 12 animals ranked: 1 Horse, 2 Rabbit, 3 Pig, 4 Dragon, 5 Snake, 6 Tiger, 7 Goat (wear red), 8 Monkey, 9 Rooster, 10 Dog, 11 Rat, 12 Ox. The one to watch in 2027 is not the Goat — it is the Ox. Full ranking with receipts: https://bazi-field-notes.vercel.app/2027-animal-ranking.html';
 if (navigator.clipboard) navigator.clipboard.writeText(text);
 trackEvent('copy_ranking');
 this.textContent = 'Copied — go send it to an Ox';
 });
 }
 var agegapCopyBtn = document.querySelector('[data-copy-agegap]');
 if (agegapCopyBtn) {
 agegapCopyBtn.addEventListener('click', function () {
 var text = 'Chinese zodiac age gap, checked: 4 or 8 years apart = always harmony-triangle teammates. 6 years = always the clash. 3 or 9 years = anything from six-harmony (Tiger x Pig) to nothing at all — the 3-6-9 taboo is a rhyme, not math. Full table: https://bazi-field-notes.vercel.app/chinese-zodiac-age-gap.html';
 if (navigator.clipboard) navigator.clipboard.writeText(text);
 trackEvent('copy_agegap');
 this.textContent = 'Copied — go settle the family argument';
 });
 }
 document.querySelectorAll('select[data-city-select]').forEach(function (sel) {
 CITIES.forEach(function (c, i) {
 var opt = document.createElement('option');
 opt.value = i; opt.textContent = c.name;
 sel.appendChild(opt);
 });
 });

 function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) {
 return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }

 function readForm(form) {
 var date = form.querySelector('[name=birthdate]').value;
 if (!date) return null;
 var parts = date.split('-').map(Number);
 var unknown = form.querySelector('[name=unknown-time]') &&
 form.querySelector('[name=unknown-time]').checked;
 var time = form.querySelector('[name=birthtime]') ?
 form.querySelector('[name=birthtime]').value : '';
 var tp = time ? time.split(':').map(Number) : [null, 0];
 var citySel = form.querySelector('[name=city]');
 var city = citySel ? CITIES[+citySel.value] : CITIES[0];
 var genderEl = form.querySelector('[name=gender]:checked');
 return {
 year: parts[0], month: parts[1], day: parts[2],
 hour: unknown ? null : tp[0], minute: tp[1] || 0,
 longitude: city.lon, timeZone: city.tz, cityName: city.name,
 gender: genderEl ? genderEl.value : null,
 trueSolarTime: !form.querySelector('[name=true-solar]') ||
 form.querySelector('[name=true-solar]').checked,
 dayBoundary: form.querySelector('[name=day-boundary]') ?
 form.querySelector('[name=day-boundary]').value : '23'
 };
 }

 function pillarCell(label, p, tg) {
 if (!p) return '<td><div class="pillar-label">' + label + '</div>' +
 '<div class="pillar-zh muted">—</div><div class="pillar-py muted">unknown hour</div></td>';
 var hidden = p.branchInfo.hidden.map(function (s) {
 return STEMS[s].zh + ' ' + STEMS[s].pinyin; }).join(' · ');
 return '<td><div class="pillar-label">' + label + '</div>' +
 '<div class="pillar-zh el-' + p.stemInfo.element + '">' + p.stemInfo.zh + '</div>' +
 '<div class="pillar-zh el-' + p.branchInfo.element + '">' + p.branchInfo.zh + '</div>' +
 '<div class="pillar-py">' + esc(p.pinyin) + '</div>' +
 '<div class="pillar-sub">' + (p.stemInfo.yang ? 'Yang' : 'Yin') + ' ' +
 ELEMENTS[p.stemInfo.element].en + ' · ' + p.branchInfo.animal + '</div>' +
 (tg ? '<div class="pillar-sub">' + tg.zh + ' ' + tg.pinyin + ' (' + tg.en + ')</div>' : '') +
 '<div class="pillar-sub muted">Hidden: ' + hidden + '</div></td>';
 }

 function elementBars(visible, hidden) {
 var max = Math.max.apply(null, visible.concat(hidden).concat([1]));
 var html = '<table class="data-table"><thead><tr><th>Element</th><th>Visible</th>' +
 '<th></th><th>Hidden stems</th></tr></thead><tbody>';
 ELEMENTS.forEach(function (e, i) {
 html += '<tr><td><span class="el-dot el-bg-' + i + '"></span>' + e.zh + ' ' +
 e.pinyin + ' · ' + e.en + '</td><td>' + visible[i] + '</td>' +
 '<td class="bar-cell"><div class="bar el-bg-' + i + '" style="width:' +
 Math.round(visible[i] / max * 100) + '%"></div></td><td>' + hidden[i] + '</td></tr>';
 });
 return html + '</tbody></table>';
 }

 var DAY_MASTER_LINES = [
 'Jia Yang Wood: the tall tree. Principled, growth-obsessed, slightly allergic to changing the plan.',
 'Yi Yin Wood: the vine. Diplomatic, adaptable, quietly gets everywhere in the end.',
 'Bing Yang Fire: the sun. Warm, expressive, and not exactly built for blending in.',
 'Ding Yin Fire: the candle flame. Focused, perceptive, small light, long shadows.',
 'Wu Yang Earth: the mountain. Steady, reliable, moves when it decides to move.',
 'Ji Yin Earth: garden soil. Practical, nurturing, remembers everyone\'s everything.',
 'Geng Yang Metal: the axe. Decisive, loyal, allergic to small talk.',
 'Xin Yin Metal: polished jewellery. Precise, aesthetic, notices the typo and the vibe.',
 'Ren Yang Water: the river. Curious, mobile, five tabs open in every direction.',
 'Gui Yin Water: rain and mist. Intuitive, patient, knows things before they are said.'
 ];

 function funElementLine(i, n) {
 var jokes = [
 'Your chart has more Wood than a forest walk — growth is clearly the theme.',
 'Your chart has more Fire than a July barbecue — subtlety was not invited.',
 'Your chart has more Earth than a garden centre — steady is your default setting.',
 'Your chart has more Metal than a cutlery drawer — standards are not a suggestion.',
 'Your chart has more Water than a rainy weekend — curiosity runs the schedule.'
 ];
 return jokes[i] + ' (' + ELEMENTS[i].en + ' ' + ELEMENTS[i].zh + ' ' +
 ELEMENTS[i].pinyin + ' shows up ' + n + ' times in the visible chart.)';
 }

 function guidedRead(result) {
 var p = result.pillars, dm = result.dayMaster;
 var animal = p.year.branchInfo.animal;
 var counts = result.elementsVisible;
 var maxI = counts.indexOf(Math.max.apply(null, counts));
 var missing = ELEMENTS.filter(function (e, i) { return counts[i] === 0; })
 .map(function (e) { return e.en; });
 var html = '<div class="tldr"><p><strong>Start here — your chart in plain English.</strong> ' +
 'Your zodiac animal is the ' + animal + ', but that is only 1 of the 8 characters in a BaZi chart. ' +
 'The character practitioners start from is your Day Master (Ri Zhu), the Heavenly Stem of your birth day: ' +
 'yours is ' + dm.zh + ' ' + dm.pinyin + '. ' + DAY_MASTER_LINES[result.dayMasterIndex] + ' ' +
 funElementLine(maxI, counts[maxI]) + ' ' +
 (missing.length ? ', and ' + missing.join(' and ') + ' does not appear visibly — common, and not a defect; check the hidden stems below before drawing conclusions' : ', and every element appears at least once') +
 '. The labels under each pillar are its Ten God (Shi Shen) — the traditional name for how that character relates to your Day Master — and the Luck Pillars (Da Yun) further down show the ten-year chapters the tradition reads your life in.</p></div>';
 return html;
 }

 function renderChart(result, input, mount, mode) {
 var p = result.pillars, dm = result.dayMaster;
 var html = guidedRead(result) +
 '<h3>Your Four Pillars (Si Zhu)</h3>' +
 '<p>Each pillar is one Heavenly Stem (Tian Gan, top) over one Earthly Branch ' +
 ' (Di Zhi, bottom). Read left to right: year, month, day, hour of birth.</p>' +
 '<table class="pillar-table"><tbody><tr>' +
 pillarCell('Year', p.year, result.tenGods.year) +
 pillarCell('Month', p.month, result.tenGods.month) +
 pillarCell('Day', p.day, null) +
 pillarCell('Hour', p.hour, result.tenGods.hour) +
 '</tr></tbody></table>' +
 '<p><strong>Day Master (Ri Zhu): ' + dm.zh + ' ' + dm.pinyin + '</strong> — ' +
 (dm.yang ? 'Yang' : 'Yin') + ' ' + ELEMENTS[dm.element].en + ' (' +
 ELEMENTS[dm.element].zh + ' ' + ELEMENTS[dm.element].pinyin + '). ' +
 'In the traditional system the Day Master is the reference point: every Ten God ' +
 ' (Shi Shen) above is read relative to it.</p>';
 if (mode !== 'day-master') {
 html += '<h3>Five Elements (Wu Xing) balance</h3>' +
 elementBars(result.elementsVisible, result.elementsHidden) +
 '<p class="muted">Visible = stems and branch elements. Hidden stems (Cang Gan) ' +
 'are counted separately, because an element missing visibly is often present hidden. ' +
 'A missing element is common and is not a defect.</p>';
 }
 if (result.luck) {
 html += '<h3>Luck Pillars (Da Yun)</h3><p>' + esc(result.luck.directionRule) +
 '. Start age ≈ ' + result.luck.startAge + ' years (' + result.luck.daysToJie +
 ' days to the neighbouring Jie term ÷ 3, the traditional rule).</p>' +
 '<table class="data-table"><thead><tr><th>Pillar</th><th>Ages</th></tr></thead><tbody>' +
 result.luck.pillars.map(function (lp) {
 return '<tr><td>' + lp.pillar.zh + ' ' + esc(lp.pillar.pinyin) + '</td><td>' +
 lp.fromAge + '–' + lp.toAge + '</td></tr>';
 }).join('') + '</tbody></table>';
 }
 var c = result.conventions;
 html += '<details class="conventions"><summary>How this chart was calculated — check it anywhere</summary><ul>' +
 '<li>Birthplace: ' + esc(input.cityName || '') + ' (' + c.longitude + '°, ' + esc(c.timeZone) +
 ', historical offset/DST applied)</li>' +
 '<li>Year pillar boundary: ' + c.yearBoundary + '; BaZi year ' + result.baziYear + '</li>' +
 '<li>Month pillar boundary: ' + c.monthBoundary + '; current term ' + result.currentJie.zh +
 ' ' + result.currentJie.pinyin + ' (' + result.currentJie.en + '), solar longitude ' +
 result.solarLongitude + '°</li>' +
 '<li>Day boundary: ' + c.dayBoundary + '</li>' +
 '<li>True solar time: ' + (c.trueSolarTime
 ? 'on, correction ' + (c.correctionMinutes >= 0 ? '+' : '') + c.correctionMinutes +
 ' minutes (longitude + equation of time ' + c.equationOfTimeMinutes + ' min)'
 : 'off') + '; time used: ' + c.localTimeUsed + '</li>' +
 '<li>Calculated locally in your browser. Your birth details were not uploaded or stored.</li></ul></details>' +
 '<p><button type="button" class="btn btn-secondary" data-copy-chart>Copy my shareable chart card</button></p>';
 mount.innerHTML = html;
 var btn = mount.querySelector('[data-copy-chart]');
 if (btn) btn.addEventListener('click', function () {
 var text = 'My BaZi Day Master is ' + dm.zh + ' ' + dm.pinyin + ' (' +
 (dm.yang ? 'Yang' : 'Yin') + ' ' + ELEMENTS[dm.element].en + '). ' +
 DAY_MASTER_LINES[result.dayMasterIndex] +
 ' My animal sign was only 1 of 8 characters. Chart: ' +
 [p.year, p.month, p.day, p.hour].map(function (x) {
 return x ? x.zh + ' ' + x.pinyin : '(hour unknown)'; }).join(' · ') +
 '\nDay Master: ' + dm.zh + ' ' + dm.pinyin + ' (' + (dm.yang ? 'Yang' : 'Yin') +
 ' ' + ELEMENTS[dm.element].en + ')\nBaZi Field Notes — conventions: Li Chun year, ' +
 'Jie-term month, day boundary ' + c.dayBoundary + ', true solar time ' +
 (c.trueSolarTime ? 'on (' + c.correctionMinutes + ' min)' : 'off');
 if (navigator.clipboard) navigator.clipboard.writeText(text);
 trackEvent('copy_chart');
 btn.textContent = 'Copied — go share it';
 });
 }

 document.querySelectorAll('form[data-bazi-form]').forEach(function (form) {
 form.addEventListener('submit', function (ev) {
 ev.preventDefault();
 var input = readForm(form);
 var mount = document.getElementById(form.getAttribute('data-target'));
 if (!input || !mount) return;
 if (input.hour === null && !form.querySelector('[name=unknown-time]')) input.hour = 12;
 renderChart(computeChart(input), input, mount, form.getAttribute('data-mode'));
 mount.scrollIntoView({ behavior: 'smooth', block: 'start' });
 });
 });

 var dmForm = document.querySelector('form[data-day-master-form]');
 if (dmForm) {
 dmForm.addEventListener('submit', function (ev) {
 ev.preventDefault();
 var date = dmForm.querySelector('[name=birthdate]').value;
 if (!date) return;
 var parts = date.split('-').map(Number);
 var r = dayMasterForDate(parts[0], parts[1], parts[2]);
 var mount = document.getElementById('day-master-result');
 mount.innerHTML = '<h3>Your Day Master: ' + r.stem.zh + ' ' + r.stem.pinyin + '</h3>' +
 '<p><strong>' + (r.stem.yang ? 'Yang' : 'Yin') + ' ' + ELEMENTS[r.stem.element].en +
 '</strong> (' + ELEMENTS[r.stem.element].zh + ' ' + ELEMENTS[r.stem.element].pinyin +
 '), day branch ' + BRANCHES[r.branchIndex].zh + ' ' + BRANCHES[r.branchIndex].pinyin +
 ' (' + BRANCHES[r.branchIndex].animal + ').</p>' +
 '<p class="muted">Born between 23:00 and midnight? Many schools start the new day ' +
 'pillar at 23:00, so also check the next date. For the full chart, use the ' +
 '<a href="bazi-calculator.html">BaZi Calculator</a>.</p>';
 mount.scrollIntoView({ behavior: 'smooth', block: 'start' });
 });
 }

 function identityCardHtml(id) {
 return '<div class="identity-card"><span class="identity-vertical" aria-hidden="true">IDENTITY CARD</span><div class="identity-kicker">Your 30-second identity card</div>' +
 '<div class="identity-headline">' + id.western.name + ' on the outside,<br>' +
 id.yearElement + ' ' + id.animal + ' × ' + id.dayMasterLabel + ' on the inside.</div>' +
 '<p>' + id.western.name + ' — ' + id.western.trait + '. In the Chinese calendar you are a ' +
 id.yearElement + ' ' + id.animal + ' (' + id.yearPillarZh + '), and your Day Master (Ri Zhu) is ' +
 id.dayMaster.zh + ' ' + id.dayMaster.pinyin + '. ' + DAY_MASTER_LINES[id.dayMasterIndex] + '</p>' +
 '<p class="muted">Your animal is 1 of 8 characters in a full BaZi chart. Year pillar follows Li Chun ' +
 ' (， ~4 Feb), so January/early-February births can differ from Lunar New Year animal charts.</p></div>';
 }
 function identityShareText(id) {
 return id.western.name + ' on the outside, ' + id.yearElement + ' ' + id.animal +
 ' × ' + id.dayMasterLabel + ' on the inside. ' + DAY_MASTER_LINES[id.dayMasterIndex] +
 ' My animal sign was only 1 of 8 characters. What\'s your inside character? https://bazi-field-notes.vercel.app/';
 }

 var idForm = document.querySelector('form[data-identity-form]');
 if (idForm) {
 idForm.addEventListener('submit', function (ev) {
 ev.preventDefault();
 var date = idForm.querySelector('[name=birthdate]').value;
 if (!date) return;
 var parts = date.split('-').map(Number);
 var id = identityForDate(parts[0], parts[1], parts[2]);
 var mount = document.getElementById('identity-result');
 mount.innerHTML = identityCardHtml(id) +
 '<p><button type="button" class="btn btn-secondary" data-copy-identity>Copy my identity card</button> ' +
 '<a class="btn" href="compatibility.html">Check my dynamic with someone</a></p>' +
 '<p>Want the other seven characters? <a href="bazi-calculator.html">Step 2 (optional): the full BaZi chart</a> ' +
 'adds birth time and city for Ten Gods and Luck Pillars.</p>';
 mount.querySelector('[data-copy-identity]').addEventListener('click', function () {
 if (navigator.clipboard) navigator.clipboard.writeText(identityShareText(id));
 trackEvent('copy_identity');
 this.textContent = 'Copied — go share it';
 });
 mount.scrollIntoView({ behavior: 'smooth', block: 'start' });
 });
 }

 var compatForm = document.querySelector('form[data-compatibility-form]');
 if (compatForm) {
 var params = new URLSearchParams(window.location.search);
 var inviter = null;
 if (params.get('fromAnimal') && params.get('fromDM') !== null) {
 var dmIdx = Math.min(9, Math.max(0, parseInt(params.get('fromDM'), 10) || 0));
 var branchIdx = BRANCHES.findIndex(function (b) { return b.animal === params.get('fromAnimal'); });
 if (branchIdx >= 0) {
 inviter = {
 name: (params.get('fromName') || '').slice(0, 30),
 animal: params.get('fromAnimal'), branchIndex: branchIdx,
 yearElement: params.get('fromElement') || '',
 dayMaster: STEMS[dmIdx], dayMasterIndex: dmIdx,
 dayMasterLabel: (STEMS[dmIdx].yang ? 'Yang' : 'Yin') + ' ' + ELEMENTS[STEMS[dmIdx].element].en
 };
 var banner = document.getElementById('invite-banner');
 if (banner) {
 banner.hidden = false;
 banner.innerHTML = '<strong>' + esc(inviter.name || ('A ' + inviter.yearElement + ' ' + inviter.animal)) +
 ' wants to check your dynamic.</strong> They are a ' + esc(inviter.yearElement) + ' ' +
 esc(inviter.animal) + ' × ' + inviter.dayMasterLabel + '. Add your birth date — 30 seconds, no sign-up.';
 }
 var aWrap = document.getElementById('person-a-wrap');
 if (aWrap) aWrap.hidden = true;
 }
 }
 compatForm.addEventListener('submit', function (ev) {
 ev.preventDefault();
 var dateB = compatForm.querySelector('[name=birthdate-b]').value;
 if (!dateB) return;
 var pb = dateB.split('-').map(Number);
 var idB = identityForDate(pb[0], pb[1], pb[2]);
 var idA, nameA = 'Person A', nameB = 'Person B';
 var nameAEl = compatForm.querySelector('[name=name-a]');
 var nameBEl = compatForm.querySelector('[name=name-b]');
 if (nameBEl && nameBEl.value.trim()) nameB = nameBEl.value.trim().slice(0, 30);
 if (inviter) {
 idA = inviter;
 nameA = inviter.name || ('A ' + inviter.yearElement + ' ' + inviter.animal);
 if (nameB === 'Person B') nameB = 'You';
 } else {
 var dateA = compatForm.querySelector('[name=birthdate-a]').value;
 if (!dateA) return;
 var pa = dateA.split('-').map(Number);
 idA = identityForDate(pa[0], pa[1], pa[2]);
 if (nameAEl && nameAEl.value.trim()) nameA = nameAEl.value.trim().slice(0, 30);
 }
 var t = compatibilityTeaser(idA, idB);
 var mount = document.getElementById('compatibility-result');
 var inviteUrl = window.location.origin + window.location.pathname +
 '?fromAnimal=' + encodeURIComponent(idB.animal) +
 '&fromElement=' + encodeURIComponent(idB.yearElement) +
 '&fromDM=' + idB.dayMasterIndex +
 (nameB !== 'Person B' && nameB !== 'You' ? '&fromName=' + encodeURIComponent(nameB) : '');
 mount.innerHTML = '<div class="identity-card"><span class="identity-vertical" aria-hidden="true">COMPATIBILITY</span><div class="identity-kicker">Your dynamic — free teaser</div>' +
 '<div class="identity-headline">' + esc(nameA) + ' the ' + idA.animal + ' × ' +
 esc(nameB) + ' the ' + idB.animal + '</div>' +
 '<p><strong>Your pairing: ' + esc(t.pairingName) + '.</strong> ' + esc(t.pairingStory) + '</p>' +
 '<p>' + esc(t.animalLine) + '</p><p>' + esc(t.elementLine) + '</p>' +
 '<p><strong>' + esc(t.verdict) + '</strong> No score — the tradition does not hand out percentages, ' +
 'and neither do we.</p></div>' +
 '<p class="muted">Send them the link — they add their own details, you both see the match. The invite link carries only your animal and Day Master, never your birth date.</p>' +
 '<p><button type="button" class="btn btn-secondary" data-copy-compat>Copy our dynamic card</button> ' +
 '<button type="button" class="btn btn-secondary" data-copy-invite>Copy invite link for someone else</button></p>';
 mount.querySelector('[data-copy-compat]').addEventListener('click', function () {
 var text = nameA + ' the ' + idA.animal + ' × ' + nameB + ' the ' + idB.animal + '. ' +
 'Our pairing: ' + t.pairingName + '. ' + t.pairingStory + ' ' + t.verdict + ' Check yours: ' + inviteUrl;
 if (navigator.clipboard) navigator.clipboard.writeText(text);
 trackEvent('copy_compat');
 this.textContent = 'Copied — go share it';
 });
 mount.querySelector('[data-copy-invite]').addEventListener('click', function () {
 if (navigator.clipboard) navigator.clipboard.writeText(inviteUrl);
 trackEvent('copy_invite');
 this.textContent = 'Invite link copied';
 });
 mount.scrollIntoView({ behavior: 'smooth', block: 'start' });
 });
 }

 var seasonalForm = document.querySelector('form[data-seasonal-form]');
 if (seasonalForm) {
 seasonalForm.addEventListener('submit', function (ev) {
 ev.preventDefault();
 var date = seasonalForm.querySelector('[name=birthdate]').value;
 if (!date) return;
 var parts = date.split('-').map(Number);
 var id = identityForDate(parts[0], parts[1], parts[2]);
 var mount = document.getElementById('seasonal-result');
 var rel = animalRelation(id.branchIndex, 7); // 2027 = Goat branch
 var lines = {
 'harmony': 'Your ' + id.animal + ' is the Goat\'s six-harmony partner (Liu He) — tradition reads 2027 as a close-alliance year for you. Good year for partnerships of every kind.',
 'same': '2027 is your ben ming nian — your own animal year. Tradition says wear red and take the year at a human pace; we say enjoy the excuse for a new red sweater.',
 'clash': 'Your ' + id.animal + ' sits opposite the Goat on the branch wheel — tradition calls 2027 a shake-up year for you. Entertainment translation: expect plot twists, keep your calendar loose.',
 'trine': 'Your ' + id.animal + ' is in the Goat\'s traditional harmony triangle — 2027 reads as an ally year in the old books. Good year to team up.',
 'neutral': 'Your ' + id.animal + ' has no strong traditional tie to the Goat — 2027 is a write-your-own-script year, which beats a scripted one.'
 };
 mount.innerHTML = '<div class="identity-card"><span class="identity-vertical" aria-hidden="true">FIRE GOAT 2027</span><div class="identity-kicker">Your personal 2027 — teaser</div>' +
 '<div class="identity-headline">' + id.yearElement + ' ' + id.animal + ' × ' + id.dayMasterLabel +
 ' meets the Fire Goat</div><p>' + lines[rel] + '</p>' +
 '<p>That is the animal-level view — 1 character of 8. Your Day Master and Luck Pillars colour it further in the ' +
 '<a href="bazi-calculator.html">full BaZi chart</a>.</p></div>';
 mount.scrollIntoView({ behavior: 'smooth', block: 'start' });
 });
 }
 });
}
