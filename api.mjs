const encoder = new TextEncoder();
const idPattern = /^[0-9]{10}$/;
const pinPattern = /^[0-9]{4}$/;
const maxPayload = 900_000;
const adminId = '6808700001';
const resetName = 'admin-only-reset-v3';
const emptyProgress = {wrong: [], history: []};

function json(value, status = 200) {
    return Response.json(value, {status, headers: {'Cache-Control': 'no-store'}});
}

function hex(bytes) {
    return Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
}

async function hash(value) {
    return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))));
}

async function verifier(env, studentId, salt, pin) {
    const key = await crypto.subtle.importKey('raw', encoder.encode(env.PIN_SECRET), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
    return hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(studentId + ':' + salt + ':' + pin))));
}

function sameVerifier(left, right) {
    let difference = left.length ^ right.length;
    for (let i = 0; i < left.length; i++) difference |= left.charCodeAt(i) ^ (right.charCodeAt(i) || 0);
    return difference === 0;
}

async function allowed(db, key, limit, now) {
    const row = await db.prepare(
        'INSERT INTO auth_limits (scope, count, expires_at) VALUES (?, 1, ?) ON CONFLICT(scope) DO UPDATE SET count = CASE WHEN expires_at <= ? THEN 1 ELSE MIN(count + 1, ?) END, expires_at = CASE WHEN expires_at <= ? THEN excluded.expires_at ELSE expires_at END RETURNING count',
    ).bind(key, now + 900, now, limit + 1, now).first();
    return row.count <= limit;
}

async function authenticate(request, env, body, registering) {
    const {studentId, pin} = body;
    const nickname = typeof body.nickname === 'string' ? body.nickname.trim() : '';
    if (typeof studentId !== 'string' || !idPattern.test(studentId) || typeof pin !== 'string'
        || !pinPattern.test(pin) || (registering && (!nickname || nickname.length > 40))) {
        return json({error: 'invalid_input'}, 400);
    }
    const db = env.DB;
    const now = Math.floor(Date.now() / 1000);
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const networkKey = 'ip:' + await hash(env.PIN_SECRET + ':' + ip);
    if (!await allowed(db, networkKey, 200, now)
        || !await allowed(db, 'id:' + studentId, 8, now)) {
        return json({error: 'try_later'}, 429);
    }

    let account;
    if (registering && studentId === adminId) return json({error: 'exists'}, 409);
    if (registering) {
        const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
        const digest = await verifier(env, studentId, salt, pin);
        const result = await db.prepare('INSERT INTO accounts (student_id, nickname, salt, verifier) VALUES (?, ?, ?, ?) ON CONFLICT(student_id) DO NOTHING')
            .bind(studentId, nickname, salt, digest).run();
        if (!result.meta.changes) return json({error: 'exists'}, 409);
        account = {nickname};
    } else {
        account = await db.prepare('SELECT nickname, salt, verifier, suspended FROM accounts WHERE student_id = ?').bind(studentId).first();
        const digest = await verifier(env, studentId, account?.salt ?? 'missing', pin);
        if (!account || !sameVerifier(digest, account.verifier)) return json({error: 'bad_login'}, 401);
        if (account.suspended) return json({error: 'suspended'}, 403);
    }

    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    await db.batch([
        db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').bind(await hash(token), studentId, now + 86400),
        db.prepare('DELETE FROM auth_limits WHERE scope = ? OR expires_at <= ?').bind('id:' + studentId, now),
        db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now),
    ]);
    const state = await db.prepare('SELECT revision, payload FROM progress WHERE student_id = ?').bind(studentId).first();
    return json({
        token, profile: {studentId, nickname: account.nickname, admin: studentId === adminId},
        revision: state?.revision ?? 0,
        progress: state ? JSON.parse(state.payload) : null,
    });
}

async function authorized(request, db) {
    const match = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('Authorization') ?? '');
    if (!match) return null;
    const tokenHash = await hash(match[1]);
    const row = await db.prepare('SELECT sessions.student_id FROM sessions JOIN accounts USING (student_id) WHERE token_hash = ? AND expires_at > ? AND accounts.suspended = 0')
        .bind(tokenHash, Math.floor(Date.now() / 1000)).first();
    return row && {studentId: row.student_id, tokenHash};
}

function validProgress(value) {
    return value && Array.isArray(value.wrong) && Array.isArray(value.history)
        && value.history.length <= 100 && value.wrong.every(id => typeof id === 'string')
        && value.history.every(item => item && typeof item.date === 'string'
            && Number.isInteger(item.total) && Number.isInteger(item.correct)
            && Number.isInteger(item.percent))
        && (value.activeRound === undefined || (value.activeRound
            && Array.isArray(value.activeRound.questions) && Array.isArray(value.activeRound.responses)
            && Number.isInteger(value.activeRound.index)));
}

async function resetAccounts(request, env) {
    const authorization = request.headers.get('Authorization') ?? '';
    if (!env.RESET_KEY || !sameVerifier(authorization, 'Bearer ' + env.RESET_KEY)) {
        return json({error: 'forbidden'}, 403);
    }
    const db = env.DB;
    if (await db.prepare('SELECT name FROM site_reset WHERE name = ?').bind(resetName).first()) {
        return json({ok: true, alreadyDone: true});
    }
    if (!pinPattern.test(env.ADMIN_INITIAL_PIN ?? '')) return json({error: 'unavailable'}, 503);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const digest = await verifier(env, adminId, salt, env.ADMIN_INITIAL_PIN);
    const results = await db.batch([
        db.prepare('INSERT INTO site_reset (name) VALUES (?)').bind(resetName),
        db.prepare('DELETE FROM progress WHERE student_id != ?').bind(adminId),
        db.prepare('DELETE FROM accounts WHERE student_id != ?').bind(adminId),
        db.prepare('DELETE FROM sessions'),
        db.prepare('DELETE FROM auth_limits'),
        db.prepare('INSERT INTO accounts (student_id, nickname, salt, verifier) VALUES (?, ?, ?, ?) ON CONFLICT(student_id) DO UPDATE SET nickname = excluded.nickname, salt = excluded.salt, verifier = excluded.verifier, suspended = 0')
            .bind(adminId, 'เพลง', salt, digest),
    ]);
    return json({ok: true, removedAccounts: results[2].meta.changes});
}

async function listStudents(request, db, session) {
    if (session.studentId !== adminId) return json({error: 'forbidden'}, 403);
    const {after = ''} = await request.json();
    if (after !== '' && (typeof after !== 'string' || !idPattern.test(after))) {
        return json({error: 'invalid_input'}, 400);
    }
    const {results} = await db.prepare(
        'SELECT accounts.student_id, accounts.nickname, accounts.suspended, progress.payload FROM accounts LEFT JOIN progress USING (student_id) WHERE accounts.student_id > ? AND accounts.student_id != ? ORDER BY accounts.student_id LIMIT 26',
    ).bind(after, adminId).all();
    const visible = results.slice(0, 25);
    return json({
        next: results.length > 25 ? visible.at(-1).student_id : null,
        students: visible.map(row => {
            const progress = row.payload ? JSON.parse(row.payload) : {};
            const subjects = [{name: 'Pathology', history: progress.history ?? []}];
            const ocularHistory = progress.subjectProgress?.['ocular-anatomy']?.history;
            if (ocularHistory?.length && !(progress.subjects ?? []).some(item => item.id === 'ocular-anatomy')) {
                subjects.push({name: 'Ocular Anatomy', history: ocularHistory});
            }
            for (const item of progress.subjects ?? []) {
                subjects.push({name: item.name, history: progress.subjectProgress?.[item.id]?.history ?? []});
            }
            return {studentId: row.student_id, nickname: row.nickname, suspended: Boolean(row.suspended), subjects};
        }),
    });
}

async function manageStudent(request, db, session) {
    if (session.studentId !== adminId) return json({error: 'forbidden'}, 403);
    const {studentId, action, nickname} = await request.json();
    if (typeof studentId !== 'string' || !idPattern.test(studentId) || studentId === adminId) {
        return json({error: 'invalid_input'}, 400);
    }

    let statements;
    if (action === 'rename' && typeof nickname === 'string' && nickname.trim() && nickname.trim().length <= 40) {
        statements = [db.prepare('UPDATE accounts SET nickname = ? WHERE student_id = ?').bind(nickname.trim(), studentId)];
    } else if (action === 'suspend' || action === 'restore') {
        statements = [
            db.prepare('UPDATE accounts SET suspended = ? WHERE student_id = ?').bind(action === 'suspend' ? 1 : 0, studentId),
            db.prepare('DELETE FROM sessions WHERE student_id = ?').bind(studentId),
        ];
    } else if (action === 'delete') {
        statements = [
            db.prepare('DELETE FROM accounts WHERE student_id = ?').bind(studentId),
            db.prepare('DELETE FROM progress WHERE student_id = ?').bind(studentId),
            db.prepare('DELETE FROM sessions WHERE student_id = ?').bind(studentId),
            db.prepare('DELETE FROM auth_limits WHERE scope = ?').bind('id:' + studentId),
        ];
    } else {
        return json({error: 'invalid_input'}, 400);
    }

    const [result] = await db.batch(statements);
    return result.meta.changes ? json({ok: true}) : json({error: 'not_found'}, 404);
}

function validSyncedData(progress) {
    return validProgress(progress)
        && (progress.subjects === undefined || (Array.isArray(progress.subjects)
            && progress.subjects.every(item => item && typeof item.id === 'string'
                && typeof item.name === 'string' && Array.isArray(item.questions))))
        && (progress.subjectProgress === undefined || (progress.subjectProgress
            && typeof progress.subjectProgress === 'object' && !Array.isArray(progress.subjectProgress)
            && Object.values(progress.subjectProgress).every(validProgress)));
}

export async function api(request, env, path) {
    if (request.method !== 'POST') return json({error: 'method'}, 405);
    const requestOrigin = request.headers.get('Origin');
    if (requestOrigin && requestOrigin !== new URL(request.url).origin) return json({error: 'origin'}, 403);
    if (!env.DB || !env.PIN_SECRET) return json({error: 'unavailable'}, 503);

    try {
        if (path === '/api/maintenance/reset') return await resetAccounts(request, env);
        if (!await env.DB.prepare('SELECT name FROM site_reset WHERE name = ?').bind(resetName).first()) {
            return json({error: 'unavailable'}, 503);
        }
        if (path === '/api/signout' || path === '/api/progress' || path === '/api/admin/students' || path === '/api/admin/manage-student') {
            const session = await authorized(request, env.DB);
            if (!session) return json({error: 'session_expired'}, 401);
            if (path === '/api/admin/manage-student') return await manageStudent(request, env.DB, session);
            if (path === '/api/admin/students') return await listStudents(request, env.DB, session);
            if (path === '/api/signout') {
                await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(session.tokenHash).run();
                return json({ok: true});
            }
            const text = await request.text();
            if (text.length > maxPayload) return json({error: 'too_large'}, 413);
            const {revision, progress = emptyProgress} = JSON.parse(text);
            if (!Number.isSafeInteger(revision) || revision < 0 || !validSyncedData(progress)) {
                return json({error: 'invalid_progress'}, 400);
            }
            const payload = JSON.stringify(progress);
            const statement = revision === 0
                ? env.DB.prepare('INSERT INTO progress SELECT ?, 1, ? WHERE EXISTS (SELECT 1 FROM sessions WHERE token_hash = ?) ON CONFLICT(student_id) DO NOTHING').bind(session.studentId, payload, session.tokenHash)
                : env.DB.prepare('UPDATE progress SET payload = ?, revision = revision + 1 WHERE student_id = ? AND revision = ? AND EXISTS (SELECT 1 FROM sessions WHERE token_hash = ?)').bind(payload, session.studentId, revision, session.tokenHash);
            const result = await statement.run();
            return result.meta.changes ? json({revision: revision + 1}) : json({error: 'newer_progress'}, 409);
        }
        if (path !== '/api/login' && path !== '/api/register') return json({error: 'not_found'}, 404);
        const text = await request.text();
        if (text.length > 4096) return json({error: 'too_large'}, 413);
        const body = JSON.parse(text);
        if (!body || typeof body !== 'object') return json({error: 'invalid_input'}, 400);
        return await authenticate(request, env, body, path === '/api/register');
    } catch (error) {
        if (error instanceof SyntaxError) return json({error: 'invalid_json'}, 400);
        return json({error: 'unavailable'}, 503);
    }
}
