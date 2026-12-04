'use strict';

const SAVE_VERSION = 1;
const KEY = 'matekaland_v2';
const RECOVERY_KEY = KEY + ':recovery';
const PENDING_KEY = KEY + ':pending';
const isRecord = value => Boolean(value) && Object.getPrototypeOf(value) === Object.prototype;
const count = value => Number.isSafeInteger(value) && value >= 0;
const fresh = (name = 'Kalandor', grade = 3) => ({
  id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
  name, grade, avatar: '🦊', stars: 0, by: {}, days: {}, worlds: {}, rounds: 0
});

function validTopic([key, value]) {
  const match = /^([1-4]):([a-z]+)$/.exec(key);
  return match && available(Number(match[1])).includes(match[2]) && isRecord(value)
    && ['n', 'first', 'solved', 'sec', 'level', 'up', 'down'].every(field => count(value[field]))
    && value.first <= value.solved && value.solved <= value.n && value.level <= 2;
}

function validProfile(profile) {
  return isRecord(profile) && typeof profile.id === 'string' && profile.id.length > 0
    && typeof profile.name === 'string' && profile.name.trim().length > 0 && profile.name.length <= 30
    && [1, 2, 3, 4].includes(profile.grade) && AV.some(([avatar]) => avatar === profile.avatar)
    && count(profile.stars) && count(profile.rounds)
    && isRecord(profile.by) && Object.entries(profile.by).every(validTopic)
    && isRecord(profile.days) && Object.entries(profile.days).every(([day, value]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(day) && isRecord(value) && count(value.n))
    && isRecord(profile.worlds) && Object.entries(profile.worlds).every(([grade, value]) =>
      /^[1-4]$/.test(grade) && count(value) && value <= 3)
    && (profile.difficulty === undefined || ['adaptive', '0', '1', '2'].includes(profile.difficulty))
    && (profile.answerMode === undefined || ['choice', 'write'].includes(profile.answerMode));
}

function migrateState(value) {
  if (!isRecord(value) || (value.version !== undefined && value.version !== SAVE_VERSION)
      || typeof value.sound !== 'boolean' || !Array.isArray(value.profiles)
      || value.profiles.length < 1 || value.profiles.length > 100
      || !value.profiles.every(validProfile)) return null;
  const ids = new Set(value.profiles.map(profile => profile.id));
  if (ids.size !== value.profiles.length || !ids.has(value.active)) return null;
  return {...value, version: SAVE_VERSION};
}

function readLocalState(storage) {
  let raw;
  try {
    raw = storage.getItem(KEY);
    if (raw === null) return {state: null, blocked: false, recovery: null};
    const state = migrateState(JSON.parse(raw));
    if (state) return {state, blocked: false, recovery: storage.getItem(RECOVERY_KEY)};
  } catch {
    if (raw === undefined) return {state: null, blocked: true, recovery: null};
  }
  try {
    storage.setItem(RECOVERY_KEY, raw);
    return {state: null, blocked: false, recovery: raw};
  } catch {
    return {state: null, blocked: true, recovery: raw};
  }
}
