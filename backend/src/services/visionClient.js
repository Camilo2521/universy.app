'use strict';

const { generateInternalToken } = require('../utils/internalToken');

const PYTHON_BASE = process.env.PYTHON_SERVICE_URL || 'http://localhost:8000';
const TIMEOUT_MS  = 5_000;

function _headers() {
  return {
    'Content-Type':      'application/json',
    'x-internal-token':  generateInternalToken(),
  };
}

async function _fetch(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${PYTHON_BASE}${path}`, {
      ...options,
      headers: { ..._headers(), ...(options.headers || {}) },
      signal: controller.signal,
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    if (err.name === 'AbortError') {
      console.warn('[visionClient] Timeout conectando a Python service');
    } else {
      console.warn('[visionClient] Python service no disponible:', err.message);
    }
    return { ok: false, fallback: true, error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

async function createSession(externalId, exerciseType) {
  return _fetch('/vision/sessions', {
    method: 'POST',
    body: JSON.stringify({ external_id: externalId, exercise_type: exerciseType }),
  });
}

async function completeSession(sessionId, payload) {
  return _fetch(`/vision/sessions/${sessionId}/complete`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

async function getSession(sessionId) {
  return _fetch(`/vision/sessions/${sessionId}`);
}

async function generateDiet(userProfile, weekStart) {
  return _fetch('/rag/diet', {
    method: 'POST',
    body: JSON.stringify({ user_profile: userProfile, week_start: weekStart }),
  });
}

async function generateRoutine(userProfile) {
  return _fetch('/rag/routine', {
    method: 'POST',
    body: JSON.stringify({ user_profile: userProfile }),
  });
}

module.exports = { createSession, completeSession, getSession, generateDiet, generateRoutine };
