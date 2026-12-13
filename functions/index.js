// Надсилає push-сповіщення, коли в парі з'являється нова місія або місію виконано.
// Тригер: Realtime Database, шлях couples/{code}/{kind}/{id}
const functions = require('@google-cloud/functions-framework');
const webpush = require('web-push');

const DB = process.env.DB_URL;
webpush.setVapidDetails('mailto:yurij.liashenko@gmail.com', process.env.VAPID_PUBLIC, process.env.VAPID_PRIVATE);

const PTS = [0, 50, 120, 250];
const get = async (p) => (await fetch(`${DB}/${p}.json`)).json();
const del = (p) => fetch(`${DB}/${p}.json`, { method: 'DELETE' });

async function send(code, who, payload) {
  const subs = (await get(`couples/${code}/subs/${who}`)) || {};
  const res = await Promise.allSettled(Object.entries(subs).map(async ([k, s]) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(payload), { TTL: 86400, urgency: 'high' });
      return 'ok';
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await del(`couples/${code}/subs/${who}/${k}`);
      return 'fail:' + (e.statusCode || e.message);
    }
  }));
  console.log('sent', code, who, payload.title, res.map(r => r.value || r.reason));
}

functions.cloudEvent('missionPush', async (ev) => {
  // subject: "refs/couples/<code>/<kind>/<id>"
  const parts = String(ev.subject || '').replace(/^refs\//, '').split('/');
  if (parts[0] !== 'couples' || parts.length < 4) return;
  const [, code, kind, id] = parts;
  if (!/^[a-z0-9]{12,40}$/.test(code)) return;
  const meta = (await get(`couples/${code}/meta`)) || {};
  const name = (k) => (k === 'g' ? meta.giver : meta.doer) || 'Партнер';
  const other = (k) => (k === 'g' ? 'd' : 'g');

  if (kind === 'ping') {
    return send(code, id, { title: '🔔 Сповіщення працюють', body: 'Тепер ти дізнаватимешся про нові й виконані місії.', tag: 'ping' });
  }
  if (kind !== 'missions') return;

  const before = ev.data && ev.data.data !== undefined ? ev.data.data : undefined;
  const m = await get(`couples/${code}/missions/${id}`);
  if (!m) return;
  const to = m.to || 'd', from = m.from || other(to);
  const wasDone = before && typeof before === 'object' ? !!before.done : false;
  const isNew = before === null || (before === undefined && Date.now() - (m.ts || 0) < 60000 && !m.done);

  if (m.done && !wasDone && Date.now() - m.done < 120000) {
    return send(code, from, { title: `✅ ${name(to)} виконав(ла) місію`, body: `${m.t} · +${PTS[m.h || 1]} поваги`, tag: 'done-' + id });
  }
  if (isNew && !m.done) {
    return send(code, to, { title: `🎯 Нова місія від ${name(from)}`, body: m.t + (m.place ? ` · 📍 ${m.place}` : ''), tag: 'new-' + id });
  }
});
