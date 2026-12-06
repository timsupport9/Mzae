import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { getDB, saveDB, genId, hashPassword } from './store.ts';
import type { UserRecord } from './store.ts';
import { buildProjectZipBuffer } from './packageZip.ts';

interface AuthedRequest extends Request {
  user?: UserRecord;
}

function sanitizeUser(u: UserRecord) {
  const { password_hash: _pw, ...safe } = u;
  return safe;
}

function parseMultipartSimple(req: Request): { fields: Record<string, string>; fileText?: string; fileName?: string } {
  const ct = String(req.headers['content-type'] || '');
  if (!ct.includes('multipart/form-data')) {
    return { fields: (req.body as Record<string, string>) || {} };
  }
  const m = ct.match(/boundary=([^\s;]+)/);
  if (!m) return { fields: {} };
  const boundary = m[1];
  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body || '');
  const parts = raw.split(`--${boundary}`);
  const fields: Record<string, string> = {};
  let fileText: string | undefined;
  let fileName: string | undefined;

  for (const part of parts) {
    const idx = part.indexOf('\r\n\r\n');
    if (idx === -1) continue;
    const header = part.slice(0, idx);
    let body = part.slice(idx + 4);
    if (body.endsWith('\r\n')) body = body.slice(0, -2);
    const nameMatch = header.match(/name="([^"]+)"/);
    if (!nameMatch) continue;
    const fnMatch = header.match(/filename="([^"]+)"/);
    if (fnMatch) {
      fileName = fnMatch[1];
      fileText = body;
    } else {
      fields[nameMatch[1]] = body;
    }
  }
  return { fields, fileText, fileName };
}

export function createApiRouter(): express.Router {
  const router = express.Router();

  // Raw parser fallback for multipart uploads
  router.use((req: Request, res: Response, next: NextFunction) => {
    const ct = String(req.headers['content-type'] || '');
    if (ct.includes('multipart/form-data')) {
      express.raw({ type: 'multipart/form-data', limit: '10mb' })(req, res, next);
    } else {
      next();
    }
  });

  function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
    const db = getDB();
    const hdr = String(req.headers.authorization || '');
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7).trim() : String(req.query.token || '');
    const sess = token ? db.sessions[token] : undefined;
    if (!sess) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    const user = db.users.find(u => u.id === sess.userId);
    if (!user || user.status === 'suspended' || user.status === 'rejected') {
      res.status(401).json({ error: 'Account unavailable' });
      return;
    }
    req.user = user;
    next();
  }

  function requireRole(...roles: Array<UserRecord['role']>) {
    return (req: AuthedRequest, res: Response, next: NextFunction) => {
      if (!req.user || !roles.includes(req.user.role)) {
        res.status(403).json({ error: 'Forbidden for current role' });
        return;
      }
      next();
    };
  }

  function pushNotification(userId: number, title: string, message: string, link?: string) {
    const db = getDB();
    db.notifications.unshift({
      id: genId(db),
      user_id: userId,
      title,
      message,
      link,
      is_read: 0,
      created_at: new Date().toISOString(),
    });
  }

  function pushAudit(action: string, target: string, targetId: number | null, actorName: string) {
    const db = getDB();
    db.auditLogs.unshift({
      id: genId(db),
      action,
      target,
      target_id: targetId,
      actor_name: actorName,
      created_at: new Date().toISOString(),
    });
  }

  /* ==================== PACKAGE ZIP DOWNLOAD ==================== */
  router.get('/package/download', async (_req, res) => {
    try {
      const buf = await buildProjectZipBuffer();
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="experthub-complete.zip"');
      res.send(buf);
    } catch (e: any) {
      res.status(500).json({ error: e?.message || 'Failed to package archive' });
    }
  });

  /* ==================== AUTH ==================== */
  router.post('/auth/login', (req, res) => {
    const db = getDB();
    const { email, password } = req.body || {};
    const user = db.users.find(u => u.email.toLowerCase() === String(email || '').trim().toLowerCase());
    if (!user || user.password_hash !== hashPassword(String(password || ''))) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    if (user.status === 'pending') {
      res.status(403).json({ error: 'Your account is awaiting admin approval.' });
      return;
    }
    if (user.status === 'suspended' || user.status === 'rejected') {
      res.status(403).json({ error: `Account is ${user.status}. Contact support.` });
      return;
    }
    const token = crypto.randomBytes(24).toString('hex');
    const refresh = crypto.randomBytes(24).toString('hex');
    db.sessions[token] = { userId: user.id, refresh, createdAt: Date.now() };
    user.last_login_at = new Date().toISOString();
    saveDB();
    res.json({ token, refresh, user: sanitizeUser(user) });
  });

  router.post('/auth/register', (req, res) => {
    const db = getDB();
    const { name, email, password, phone, role = 'learner', extra = {} } = req.body || {};
    if (!name || !email || !password) {
      res.status(400).json({ error: 'Name, email, and password are required' });
      return;
    }
    if (db.users.some(u => u.email.toLowerCase() === String(email).toLowerCase())) {
      res.status(409).json({ error: 'An account with that email already exists' });
      return;
    }
    const status: UserRecord['status'] = role === 'learner' ? 'active' : 'pending';
    const userId = genId(db);
    let institutionId: number | undefined;
    let institutionName: string | undefined;

    if (role === 'institution') {
      institutionId = genId(db);
      institutionName = extra.institution_name || `${name} Academy`;
      db.institutions.push({
        id: institutionId,
        name: institutionName,
        type: extra.institution_type || 'corporate',
        industry: extra.industry || 'Technology',
        contact_email: email,
        ops_manager_id: userId,
        ops_manager_name: name,
        ops_manager_email: extra.ops_manager_email || email,
        programme_count: 0,
        status: 'pending',
        created_at: new Date().toISOString(),
      });
    }

    const user: UserRecord = {
      id: userId,
      name,
      email,
      password_hash: hashPassword(password),
      role,
      status,
      phone,
      timezone: 'UTC',
      intent: 'both',
      specialization: extra.specialization,
      hourly_rate: extra.hourly_rate ? Number(extra.hourly_rate) : undefined,
      bio: extra.bio,
      average_rating: 0,
      total_earnings: 0,
      institution_id: institutionId,
      institution_name: institutionName,
      institution_role: role === 'institution' ? 'operations_manager' : undefined,
      created_at: new Date().toISOString(),
    };

    db.users.push(user);
    if (role === 'learner') {
      db.wallets[userId] = { balance: 250, ledger: [{ id: genId(db), reason: 'Welcome starter credit', amount: 250, created_at: new Date().toISOString() }] };
      db.userXP[userId] = { xp: 50, current_streak: 1, longest_streak: 1, last_active: new Date().toISOString() };
    } else {
      pushNotification(1, 'Approval needed', `${name} (${role}) registered and awaits approval.`);
    }
    saveDB();
    res.status(201).json({
      message: status === 'active' ? 'Account created! You can sign in now.' : 'Submitted for admin approval.',
      user: sanitizeUser(user),
    });
  });

  router.post('/auth/refresh', (req, res) => {
    const db = getDB();
    const { refresh } = req.body || {};
    const entry = Object.entries(db.sessions).find(([, s]) => s.refresh === refresh);
    if (!entry) {
      res.status(401).json({ error: 'Invalid refresh token' });
      return;
    }
    const newToken = crypto.randomBytes(24).toString('hex');
    db.sessions[newToken] = { userId: entry[1].userId, refresh, createdAt: Date.now() };
    saveDB();
    res.json({ token: newToken });
  });

  router.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: sanitizeUser(req.user!) });
  });

  router.post('/auth/logout', (req, res) => {
    const db = getDB();
    const hdr = String(req.headers.authorization || '');
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7).trim() : '';
    if (token && db.sessions[token]) {
      delete db.sessions[token];
      saveDB();
    }
    res.json({ ok: true });
  });

  router.post('/auth/forgot', (req, res) => {
    const db = getDB();
    const { email } = req.body || {};
    const tok = crypto.randomBytes(16).toString('hex');
    if (email) {
      db.resetTokens[tok] = { email, expiresAt: Date.now() + 3600000 };
      saveDB();
    }
    res.json({ ok: true, reset_token: tok });
  });

  router.post('/auth/reset', (req, res) => {
    const db = getDB();
    const { token, password } = req.body || {};
    const entry = db.resetTokens[token];
    if (!entry || entry.expiresAt < Date.now()) {
      res.status(400).json({ error: 'Reset token invalid or expired' });
      return;
    }
    const user = db.users.find(u => u.email.toLowerCase() === entry.email.toLowerCase());
    if (user) {
      user.password_hash = hashPassword(password);
      delete db.resetTokens[token];
      saveDB();
    }
    res.json({ ok: true });
  });

  router.post('/auth/setup-account', (req, res) => {
    const db = getDB();
    const { email, password } = req.body || {};
    const user = db.users.find(u => u.email.toLowerCase() === String(email || '').toLowerCase());
    if (!user) {
      res.status(404).json({ error: 'Account not found' });
      return;
    }
    user.password_hash = hashPassword(password);
    user.status = 'active';
    saveDB();
    res.json({ ok: true });
  });

  router.put('/auth/password', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const { old_password, new_password } = req.body || {};
    if (req.user!.password_hash !== hashPassword(String(old_password || ''))) {
      res.status(400).json({ error: 'Current password is incorrect' });
      return;
    }
    req.user!.password_hash = hashPassword(String(new_password));
    saveDB();
    res.json({ ok: true });
  });

  /* ==================== PUBLIC VERIFY ==================== */
  router.get('/verify/:serial', (req, res) => {
    const db = getDB();
    const serial = String(req.params.serial || '');
    const instCert = db.institutionCertificates.find(c => c.serial === serial);
    if (instCert) {
      const expired = instCert.expires_at && new Date(instCert.expires_at) < new Date();
      res.json({
        valid: !instCert.revoked && !expired,
        status: instCert.revoked ? 'revoked' : expired ? 'expired' : 'valid',
        certificate: {
          ...instCert,
          institution_name: db.institutions.find(i => i.id === instCert.institution_id)?.name || 'ExpertHub',
        },
      });
      return;
    }
    const userCert = db.userCertificates.find(c => c.serial === serial);
    if (userCert) {
      const holder = db.users.find(u => u.id === userCert.user_id);
      res.json({
        valid: true,
        status: 'valid',
        certificate: {
          ...userCert,
          trainee_name: holder?.name || 'Learner',
          title: userCert.course_title,
          institution_name: 'ExpertHub E-School',
        },
      });
      return;
    }
    res.status(404).json({ valid: false, status: 'not_found' });
  });

  /* ==================== COMMON ==================== */
  router.get('/common/notifications', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const list = db.notifications.filter(n => n.user_id === req.user!.id || n.user_id === 0);
    res.json({ notifications: list });
  });

  router.put('/common/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    db.notifications.forEach(n => {
      if (n.user_id === req.user!.id || n.user_id === 0) n.is_read = 1;
    });
    saveDB();
    res.json({ ok: true });
  });

  router.put('/common/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const n = db.notifications.find(x => String(x.id) === req.params.id);
    if (n) { n.is_read = 1; saveDB(); }
    res.json({ ok: true });
  });

  router.get('/common/events', requireAuth, (_req, res) => {
    res.json({ events: getDB().events });
  });

  router.post('/common/events/:id/register', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const ev = db.events.find(e => String(e.id) === req.params.id);
    if (!ev) { res.status(404).json({ error: 'Event not found' }); return; }
    if (!db.eventRegistrations.some(r => r.event_id === ev.id && r.user_id === req.user!.id)) {
      db.eventRegistrations.push({ user_id: req.user!.id, event_id: ev.id, registered_at: new Date().toISOString() });
      ev.registered_count = (ev.registered_count || 0) + 1;
      saveDB();
    }
    res.json({ ok: true });
  });

  router.get('/common/consultations', requireAuth, (_req, res) => {
    res.json({ consultations: getDB().consultations });
  });

  router.put('/common/consultations/:id/assign', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDB();
    const c = db.consultations.find(x => String(x.id) === req.params.id);
    const exp = db.users.find(u => u.id === Number(req.body.expert_id));
    if (!c || !exp) { res.status(404).json({ error: 'Not found' }); return; }
    c.expert_id = exp.id;
    c.expert_name = exp.name;
    c.expert_email = exp.email;
    c.expert_specialization = exp.specialization;
    c.status = 'pending_expert_confirmation';
    pushNotification(exp.id, 'Consultation assigned', `You were assigned "${c.title}".`);
    saveDB();
    res.json({ consultation: c });
  });

  router.get('/common/consultations/:id/messages', requireAuth, (req, res) => {
    const db = getDB();
    const msgs = db.consultationMessages.filter(m => String(m.consultation_id) === req.params.id);
    res.json({ messages: msgs });
  });

  router.post('/common/consultations/:id/messages', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const msg = {
      id: genId(db),
      consultation_id: Number(req.params.id),
      sender_id: req.user!.id,
      sender_name: req.user!.name,
      message: String(req.body.message || ''),
      created_at: new Date().toISOString(),
      read_at: null,
    };
    db.consultationMessages.push(msg);
    saveDB();
    res.status(201).json({ message: msg });
  });

  router.post('/common/consultations/:id/attachments', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const parsed = parseMultipartSimple(req);
    const msg = {
      id: genId(db),
      consultation_id: Number(req.params.id),
      sender_id: req.user!.id,
      sender_name: req.user!.name,
      message: `Shared file: ${parsed.fileName || 'attachment.pdf'}`,
      attachment_url: `#attachment-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    db.consultationMessages.push(msg);
    saveDB();
    res.status(201).json({ message: msg });
  });

  /* ==================== E-SCHOOL ==================== */
  router.get('/eschool/courses', requireAuth, (_req, res) => {
    res.json({ courses: getDB().courses });
  });

  router.get('/eschool/courses/:id/curriculum', requireAuth, (req, res) => {
    const db = getDB();
    const cid = Number(req.params.id);
    const course = db.courses.find(c => c.id === cid);
    if (!course) { res.status(404).json({ error: 'Course not found' }); return; }
    const mods = db.courseModules
      .filter(m => m.course_id === cid)
      .sort((a, b) => a.position - b.position)
      .map(m => ({
        ...m,
        lessons: db.courseLessons
          .filter(l => l.module_id === m.id)
          .map(l => ({
            ...l,
            progress: db.lessonProgress.find(p => p.lesson_id === l.id && p.user_id === (req as AuthedRequest).user!.id) || null,
          })),
      }));
    res.json({ course, modules: mods });
  });

  router.get('/eschool/lessons/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const lid = Number(req.params.id);
    const lesson = db.courseLessons.find(l => l.id === lid);
    if (!lesson) { res.status(404).json({ error: 'Lesson not found' }); return; }
    const progress = db.lessonProgress.find(p => p.lesson_id === lid && p.user_id === req.user!.id) || null;
    res.json({ lesson, progress });
  });

  router.post('/eschool/lessons/:id/progress', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const lid = Number(req.params.id);
    const lesson = db.courseLessons.find(l => l.id === lid);
    if (!lesson) { res.status(404).json({ error: 'Lesson not found' }); return; }

    let prog = db.lessonProgress.find(p => p.lesson_id === lid && p.user_id === req.user!.id);
    const wasCompleted = prog?.status === 'completed';
    if (!prog) {
      prog = { user_id: req.user!.id, lesson_id: lid, course_id: lesson.course_id, status: req.body.status || 'in_progress', position_seconds: req.body.position_seconds || 0 };
      db.lessonProgress.push(prog);
    } else {
      if (req.body.status) prog.status = req.body.status;
      if (req.body.position_seconds !== undefined) prog.position_seconds = req.body.position_seconds;
    }

    if (req.body.status === 'completed' && !wasCompleted) {
      const xpEntry = db.userXP[req.user!.id] || { xp: 0, current_streak: 1, longest_streak: 1, last_active: new Date().toISOString() };
      xpEntry.xp += req.body.quiz_perfect ? 50 : 15;
      xpEntry.last_active = new Date().toISOString();
      db.userXP[req.user!.id] = xpEntry;
    }

    // Recompute course progress
    const totalLessons = db.courseLessons.filter(l => l.course_id === lesson.course_id).length;
    const completedLessons = db.lessonProgress.filter(p => p.course_id === lesson.course_id && p.user_id === req.user!.id && p.status === 'completed').length;
    const pct = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 100;
    const enr = db.enrollments.find(e => e.course_id === lesson.course_id && e.user_id === req.user!.id);
    if (enr) {
      enr.progress = pct;
      if (pct >= 100 && !enr.completed_at) {
        enr.completed_at = new Date().toISOString();
        const course = db.courses.find(c => c.id === lesson.course_id);
        if (course && !db.userCertificates.some(c => c.course_id === course.id && c.user_id === req.user!.id)) {
          db.userCertificates.push({
            id: genId(db),
            user_id: req.user!.id,
            course_id: course.id,
            course_title: course.title,
            serial: `EH-ESCH-2026-${Math.floor(1000 + Math.random() * 9000)}`,
            final_score: req.body.score || 92,
            grade: 'Distinction',
            issued_at: new Date().toISOString(),
            blockchain_hash: `0x${crypto.randomBytes(32).toString('hex')}`,
            linkedin_share_url: 'https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME',
          });
        }
      }
    }

    saveDB();
    res.json({ progress: prog, course_progress: pct });
  });

  router.get('/eschool/lessons/:id/notes', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const notes = db.lessonNotes.filter(n => String(n.lesson_id) === req.params.id && n.user_id === req.user!.id);
    res.json({ notes });
  });

  router.post('/eschool/lessons/:id/notes', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const lid = Number(req.params.id);
    const lesson = db.courseLessons.find(l => l.id === lid);
    const note = {
      id: genId(db),
      user_id: req.user!.id,
      lesson_id: lid,
      lesson_title: lesson?.title || 'Lesson',
      content: String(req.body.content || ''),
      created_at: new Date().toISOString(),
    };
    db.lessonNotes.unshift(note);
    saveDB();
    res.status(201).json({ note });
  });

  router.get('/eschool/lessons/:id/questions', requireAuth, (req, res) => {
    const db = getDB();
    res.json({ questions: db.lessonQuestions.filter(q => String(q.lesson_id) === req.params.id) });
  });

  router.post('/eschool/lessons/:id/questions', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const q = {
      id: genId(db),
      lesson_id: Number(req.params.id),
      user_id: req.user!.id,
      asker_name: req.user!.name,
      question: String(req.body.question || ''),
      answer: null,
      created_at: new Date().toISOString(),
    };
    db.lessonQuestions.unshift(q);
    saveDB();
    res.status(201).json({ question: q });
  });

  router.get('/eschool/courses/:id/discussions', requireAuth, (req, res) => {
    const db = getDB();
    res.json({ discussions: db.courseDiscussions.filter(d => String(d.course_id) === req.params.id) });
  });

  router.post('/eschool/discussions', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const d = {
      id: genId(db),
      course_id: Number(req.body.course_id),
      lesson_id: Number(req.body.lesson_id),
      author_name: req.user!.name,
      body: String(req.body.body || ''),
      upvotes: 0,
      created_at: new Date().toISOString(),
    };
    db.courseDiscussions.unshift(d);
    saveDB();
    res.status(201).json({ discussion: d });
  });

  router.post('/eschool/discussions/:id/upvote', requireAuth, (req, res) => {
    const db = getDB();
    const d = db.courseDiscussions.find(x => String(x.id) === req.params.id);
    if (d) { d.upvotes = (d.upvotes || 0) + 1; saveDB(); }
    res.json({ upvotes: d?.upvotes || 0 });
  });

  router.post('/eschool/enroll', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const cid = Number(req.body.course_id);
    const course = db.courses.find(c => c.id === cid);
    if (!course) { res.status(404).json({ error: 'Course not found' }); return; }
    if (db.enrollments.some(e => e.user_id === req.user!.id && e.course_id === cid)) {
      res.status(400).json({ error: 'Already enrolled in this course' });
      return;
    }

    let discount = 0;
    if (req.body.coupon_code) {
      const cp = db.coupons.find(c => c.code.toUpperCase() === String(req.body.coupon_code).toUpperCase() && c.active);
      if (cp) {
        discount = cp.discount_type === 'percent' ? (course.price * cp.discount_value) / 100 : cp.discount_value;
        cp.used_count = (cp.used_count || 0) + 1;
      }
    }
    const paid = Math.max(0, Number(course.price || 0) - discount);
    const wallet = db.wallets[req.user!.id] || { balance: 0, ledger: [] };
    if (wallet.balance < paid) {
      res.status(400).json({ error: `Insufficient wallet balance (${paid} required). Top up your wallet first.` });
      return;
    }
    wallet.balance -= paid;
    wallet.ledger.unshift({ id: genId(db), reason: `Enrolled: ${course.title}`, amount: -paid, created_at: new Date().toISOString() });
    db.wallets[req.user!.id] = wallet;

    db.enrollments.push({
      id: genId(db),
      user_id: req.user!.id,
      course_id: cid,
      title: course.title,
      enrollment_type: course.course_type,
      progress: 0,
      paid_amount: paid,
      enrolled_at: new Date().toISOString(),
    });
    course.enrolled_count = (course.enrolled_count || 0) + 1;
    db.transactions.unshift({
      id: genId(db),
      reference: `TXN-${Date.now().toString(36).toUpperCase()}`,
      user_id: req.user!.id,
      user_name: req.user!.name,
      description: `Course: ${course.title}`,
      amount: paid,
      provider: 'wallet',
      status: 'completed',
      created_at: new Date().toISOString(),
    });
    saveDB();
    res.json({ paid, discount });
  });

  router.post('/eschool/courses/:id/start-trial', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const cid = Number(req.params.id);
    const course = db.courses.find(c => c.id === cid);
    if (!course) { res.status(404).json({ error: 'Course not found' }); return; }
    if (!db.enrollments.some(e => e.user_id === req.user!.id && e.course_id === cid)) {
      db.enrollments.push({
        id: genId(db),
        user_id: req.user!.id,
        course_id: cid,
        title: course.title,
        enrollment_type: 'trial',
        progress: 0,
        paid_amount: 0,
        enrolled_at: new Date().toISOString(),
      });
      saveDB();
    }
    res.json({ ok: true });
  });

  router.post('/eschool/bundles/:id/purchase', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const b = db.courseBundles.find(x => String(x.id) === req.params.id);
    if (!b) { res.status(404).json({ error: 'Bundle not found' }); return; }
    const wallet = db.wallets[req.user!.id] || { balance: 0, ledger: [] };
    if (wallet.balance < b.price) {
      res.status(400).json({ error: 'Insufficient wallet balance' });
      return;
    }
    wallet.balance -= b.price;
    wallet.ledger.unshift({ id: genId(db), reason: `Bundle: ${b.title}`, amount: -b.price, created_at: new Date().toISOString() });
    db.wallets[req.user!.id] = wallet;
    for (const cid of b.course_ids || []) {
      const course = db.courses.find(c => c.id === cid);
      if (course && !db.enrollments.some(e => e.user_id === req.user!.id && e.course_id === cid)) {
        db.enrollments.push({
          id: genId(db),
          user_id: req.user!.id,
          course_id: cid,
          title: course.title,
          enrollment_type: course.course_type,
          progress: 0,
          paid_amount: 0,
          enrolled_at: new Date().toISOString(),
        });
      }
    }
    saveDB();
    res.json({ ok: true });
  });

  /* ==================== USER / LEARNER ==================== */
  router.get('/user/experts', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({ experts: db.users.filter(u => u.role === 'expert' && u.status === 'active').map(sanitizeUser) });
  });

  router.get('/user/experts/:id', requireAuth, (req, res) => {
    const db = getDB();
    const exp = db.users.find(u => String(u.id) === req.params.id && u.role === 'expert');
    if (!exp) { res.status(404).json({ error: 'Expert not found' }); return; }
    const reviews = db.reviews.filter(r => r.expert_id === exp.id && r.status === 'published');
    res.json({ expert: sanitizeUser(exp), reviews });
  });

  router.get('/user/enrollments', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    res.json({ enrollments: db.enrollments.filter(e => e.user_id === req.user!.id) });
  });

  router.post('/user/enrollments/:id/refund', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const enr = db.enrollments.find(e => String(e.id) === req.params.id && e.user_id === req.user!.id);
    if (!enr) { res.status(404).json({ error: 'Enrollment not found' }); return; }
    const ref = {
      id: genId(db),
      user_id: req.user!.id,
      user_name: req.user!.name,
      enrollment_id: enr.id,
      course_title: enr.title,
      amount: enr.paid_amount || 99,
      reason: String(req.body.reason || ''),
      status: 'requested',
      requested_at: new Date().toISOString(),
    };
    db.userRefunds.unshift(ref);
    saveDB();
    res.status(201).json({ refund: ref });
  });

  router.get('/user/wallet', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const w = db.wallets[req.user!.id] || { balance: 0, ledger: [] };
    res.json(w);
  });

  router.post('/user/wallet/topup', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const amount = Number(req.body.amount || 0);
    if (amount <= 0) { res.status(400).json({ error: 'Invalid amount' }); return; }
    const w = db.wallets[req.user!.id] || { balance: 0, ledger: [] };
    w.balance += amount;
    w.ledger.unshift({ id: genId(db), reason: `Top-up via ${req.body.provider || 'stripe'}`, amount, created_at: new Date().toISOString() });
    db.wallets[req.user!.id] = w;
    db.transactions.unshift({
      id: genId(db),
      reference: `TOP-${Date.now().toString(36).toUpperCase()}`,
      user_id: req.user!.id,
      user_name: req.user!.name,
      description: 'Wallet Top-up',
      amount,
      provider: req.body.provider || 'stripe',
      status: 'completed',
      created_at: new Date().toISOString(),
    });
    saveDB();
    res.json(w);
  });

  router.get('/user/transactions', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    res.json({ transactions: db.transactions.filter(t => t.user_id === req.user!.id) });
  });

  router.get('/user/claims', requireAuth, (req: AuthedRequest, res) => {
    res.json({ claims: getDB().claims.filter(c => c.user_id === req.user!.id) });
  });

  router.post('/user/claims', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const c = {
      id: genId(db),
      user_id: req.user!.id,
      ...req.body,
      status: 'open',
      created_at: new Date().toISOString(),
    };
    db.claims.unshift(c);
    saveDB();
    res.status(201).json({ claim: c });
  });

  router.get('/user/tickets', requireAuth, (req: AuthedRequest, res) => {
    res.json({ tickets: getDB().tickets.filter(t => t.user_id === req.user!.id) });
  });

  router.post('/user/tickets', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const ref = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;
    const t = {
      id: genId(db),
      reference: ref,
      user_id: req.user!.id,
      user_name: req.user!.name,
      subject: req.body.subject,
      description: req.body.description,
      priority: req.body.priority || 'normal',
      category: req.body.category || 'general',
      status: 'open',
      replies: [],
      created_at: new Date().toISOString(),
    };
    db.tickets.unshift(t);
    saveDB();
    res.status(201).json({ reference: ref, ticket: t });
  });

  router.post('/user/tickets/:id/replies', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const t = db.tickets.find(x => String(x.id) === req.params.id);
    if (!t) { res.status(404).json({ error: 'Ticket not found' }); return; }
    t.replies = t.replies || [];
    t.replies.push({ author: req.user!.name, message: req.body.message, created_at: new Date().toISOString() });
    saveDB();
    res.json({ ticket: t });
  });

  router.get('/user/certificates', requireAuth, (req: AuthedRequest, res) => {
    res.json({ certificates: getDB().userCertificates.filter(c => c.user_id === req.user!.id) });
  });

  router.get('/user/preferences', requireAuth, (req: AuthedRequest, res) => {
    res.json({ intent: req.user!.intent || 'both' });
  });

  router.put('/user/preferences', requireAuth, (req: AuthedRequest, res) => {
    req.user!.intent = req.body.intent || 'both';
    saveDB();
    res.json({ intent: req.user!.intent });
  });

  router.put('/user/profile', requireAuth, (req: AuthedRequest, res) => {
    const { name, phone, timezone, intent } = req.body || {};
    if (name) req.user!.name = name;
    if (phone !== undefined) req.user!.phone = phone;
    if (timezone) req.user!.timezone = timezone;
    if (intent) req.user!.intent = intent;
    saveDB();
    res.json({ user: sanitizeUser(req.user!) });
  });

  router.get('/user/shortlist', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const items = db.userShortlists
      .filter(s => s.user_id === req.user!.id)
      .map(s => {
        const exp = db.users.find(u => u.id === s.expert_id);
        return exp ? { ...sanitizeUser(exp), expert_id: exp.id } : null;
      })
      .filter(Boolean);
    res.json({ shortlist: items });
  });

  router.post('/user/shortlist/toggle', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const eid = Number(req.body.expert_id);
    const idx = db.userShortlists.findIndex(s => s.user_id === req.user!.id && s.expert_id === eid);
    if (idx >= 0) db.userShortlists.splice(idx, 1);
    else db.userShortlists.push({ user_id: req.user!.id, expert_id: eid });
    saveDB();
    res.json({ ok: true });
  });

  router.get('/user/packages', requireAuth, (req: AuthedRequest, res) => {
    res.json({ packages: getDB().userPackages.filter(p => p.user_id === req.user!.id) });
  });

  router.get('/user/wishlist', requireAuth, (req: AuthedRequest, res) => {
    res.json({ items: getDB().wishlists.filter(w => w.user_id === req.user!.id) });
  });

  router.post('/user/wishlist/toggle', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const cid = Number(req.body.course_id);
    const idx = db.wishlists.findIndex(w => w.user_id === req.user!.id && w.course_id === cid);
    if (idx >= 0) db.wishlists.splice(idx, 1);
    else db.wishlists.push({ user_id: req.user!.id, course_id: cid });
    saveDB();
    res.json({ ok: true });
  });

  router.get('/user/xp', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const x = db.userXP[req.user!.id] || { xp: 0, current_streak: 0, longest_streak: 0 };
    const level = Math.max(1, Math.floor(Math.sqrt(x.xp / 100)) + 1);
    res.json({ ...x, level });
  });

  router.get('/user/badges', requireAuth, (req: AuthedRequest, res) => {
    res.json({ badges: getDB().userBadges.filter(b => b.user_id === req.user!.id) });
  });

  router.get('/user/learning-paths', requireAuth, (_req, res) => {
    res.json({ paths: getDB().coursePaths });
  });

  router.get('/user/bundles', requireAuth, (_req, res) => {
    res.json({ bundles: getDB().courseBundles });
  });

  router.get('/user/refunds', requireAuth, (req: AuthedRequest, res) => {
    res.json({ refunds: getDB().userRefunds.filter(r => r.user_id === req.user!.id) });
  });

  router.get('/user/watch-history', requireAuth, (req: AuthedRequest, res) => {
    res.json({ history: getDB().watchHistory.filter(h => h.user_id === req.user!.id) });
  });

  router.get('/user/course-reviews', requireAuth, (_req, res) => {
    res.json({ reviews: getDB().courseReviews });
  });

  router.post('/user/course-reviews', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const rv = { id: genId(db), user_id: req.user!.id, author_name: req.user!.name, ...req.body, created_at: new Date().toISOString() };
    db.courseReviews.unshift(rv);
    saveDB();
    res.status(201).json({ review: rv });
  });

  router.post('/user/reviews', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const rv = { id: genId(db), author_id: req.user!.id, author_name: req.user!.name, ...req.body, status: 'published', created_at: new Date().toISOString() };
    db.reviews.unshift(rv);
    saveDB();
    res.status(201).json({ review: rv });
  });

  router.post('/user/consultations', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const exp = req.body.expert_id ? db.users.find(u => u.id === Number(req.body.expert_id)) : null;
    const c = {
      id: genId(db),
      user_id: req.user!.id,
      client_name: req.user!.name,
      client_email: req.user!.email,
      expert_id: exp?.id || null,
      expert_name: exp?.name || null,
      expert_specialization: exp?.specialization || '',
      title: req.body.title,
      description: req.body.description,
      consultation_type: req.body.consultation_type || 'video',
      priority: req.body.priority || 'normal',
      duration_minutes: 30,
      price: exp?.hourly_rate ? Math.round(exp.hourly_rate / 2) : 60,
      status: exp ? 'pending_expert_confirmation' : 'pending_payment',
      created_at: new Date().toISOString(),
    };
    db.consultations.unshift(c);
    saveDB();
    res.status(201).json({ consultation: c });
  });

  router.get('/user/gdpr-export', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const payload = {
      user: sanitizeUser(req.user!),
      enrollments: db.enrollments.filter(e => e.user_id === req.user!.id),
      consultations: db.consultations.filter(c => c.user_id === req.user!.id),
      certificates: db.userCertificates.filter(c => c.user_id === req.user!.id),
      exported_at: new Date().toISOString(),
    };
    res.setHeader('Content-Disposition', 'attachment; filename="experthub-gdpr-export.json"');
    res.json(payload);
  });

  router.post('/user/gdpr-delete', requireAuth, (req: AuthedRequest, res) => {
    pushAudit('user.gdpr_delete_requested', 'user', req.user!.id, req.user!.name);
    saveDB();
    res.json({ ok: true });
  });

  /* ==================== CONSULTATIONS ==================== */
  router.post('/consultations/match', requireAuth, (req, res) => {
    const db = getDB();
    const { problemText = '', topic = '', domain = 'all', budget, max_rate, language } = req.body || {};
    const query = String(problemText || topic || '').toLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);
    const rateCap = Number(max_rate || budget || 0);

    let matches = db.users
      .filter(u => u.role === 'expert' && u.status === 'active')
      .filter(u => domain === 'all' || !domain || (u.domain_category || '').toLowerCase() === String(domain).toLowerCase())
      .filter(u => !language || (u.languages || ['English']).some(l => l.toLowerCase().includes(String(language).toLowerCase())))
      .map(u => {
        const hay = `${u.domain_category || ''} ${(u.subfields || []).join(' ')} ${(u.decision_frameworks || []).join(' ')} ${u.specialization || ''} ${u.bio || ''} ${u.name}`.toLowerCase();
        const score = terms.reduce((acc, t) => acc + (hay.includes(t) ? 2 : 0), 0)
          + (domain && domain !== 'all' && (u.domain_category || '').toLowerCase() === String(domain).toLowerCase() ? 3 : 0);
        return { ...sanitizeUser(u), _score: score };
      });
    if (rateCap > 0) matches = matches.filter(m => Number(m.hourly_rate || 0) <= rateCap);
    matches.sort((a, b) => b._score - a._score || (b.average_rating || 0) - (a.average_rating || 0));
    res.json({ matches: matches.slice(0, 8) });
  });

  router.post('/consultations/instant', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const { expert_id, topic, domain_category, intake_brief } = req.body || {};
    const exp = (expert_id ? db.users.find(u => u.id === Number(expert_id) && u.role === 'expert' && u.status === 'active') : null)
      || db.users.find(u => u.role === 'expert' && u.status === 'active' && (!domain_category || u.domain_category === domain_category) && u.instant_available)
      || db.users.find(u => u.role === 'expert' && u.status === 'active' && (!domain_category || u.domain_category === domain_category))
      || db.users.find(u => u.role === 'expert' && u.status === 'active');
    if (!exp) { res.status(404).json({ error: 'No experts online right now' }); return; }
    const c = {
      id: genId(db),
      user_id: req.user!.id,
      client_name: req.user!.name,
      client_email: req.user!.email,
      expert_id: exp.id,
      expert_name: exp.name,
      expert_specialization: exp.specialization,
      domain_category: domain_category || exp.domain_category || 'General Decision Advisory',
      title: `Instant: ${topic || 'Live Decision Consultation'}`,
      description: String(topic || ''),
      consultation_type: 'video',
      session_type: 'instant',
      duration_minutes: 30,
      price: Math.round((exp.hourly_rate || 100) / 2),
      payment_status: 'held',
      status: 'confirmed',
      intake_brief: intake_brief || null,
      scheduled_at: new Date(Date.now() + 10 * 60000).toISOString(),
      created_at: new Date().toISOString(),
    };
    db.consultations.unshift(c);
    pushNotification(exp.id, 'Instant session matched', `${req.user!.name} requested an instant session.`);
    saveDB();
    res.status(201).json({ consultation: c, expert: sanitizeUser(exp) });
  });

  router.post('/consultations/book', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const {
      expert_id,
      slot_id,
      title,
      description,
      consultation_type = 'video',
      duration_minutes = 30,
      domain_category,
      intake_brief,
      use_package_id,
      participants,
    } = req.body || {};
    const exp = db.users.find(u => u.id === Number(expert_id));
    if (!exp) { res.status(404).json({ error: 'Expert not found' }); return; }
    const slot = slot_id ? db.consultationSlots.find(s => s.id === Number(slot_id)) : null;
    let price = slot?.price || Math.round(((exp.hourly_rate || 100) * Number(duration_minutes)) / 60);
    let paymentStatus = 'held';

    if (use_package_id) {
      const pkg = db.userPackages.find(p => p.id === Number(use_package_id) && p.user_id === req.user!.id && (p.sessions_remaining || 0) > 0);
      if (!pkg) {
        res.status(400).json({ error: 'Selected package has no remaining session credits.' });
        return;
      }
      pkg.sessions_remaining -= 1;
      price = 0;
      paymentStatus = 'package_credit';
    } else {
      const wallet = db.wallets[req.user!.id] || { balance: 0, ledger: [] };
      if (wallet.balance < price) {
        res.status(400).json({ error: 'Insufficient wallet balance for escrow hold.' });
        return;
      }
      wallet.balance -= price;
      wallet.ledger.unshift({ id: genId(db), reason: `Escrow hold: ${title}`, amount: -price, created_at: new Date().toISOString() });
      db.wallets[req.user!.id] = wallet;
    }

    if (slot) slot.status = 'booked';

    const cid = genId(db);
    const c = {
      id: cid,
      user_id: req.user!.id,
      client_name: req.user!.name,
      client_email: req.user!.email,
      expert_id: exp.id,
      expert_name: exp.name,
      expert_email: exp.email,
      expert_specialization: exp.specialization,
      domain_category: domain_category || exp.domain_category || 'Decision Advisory',
      slot_id: slot?.id || null,
      title: title || 'Decision Consultation',
      description: description || '',
      consultation_type,
      session_type: 'scheduled',
      duration_minutes: Number(duration_minutes),
      price,
      payment_status: paymentStatus,
      status: 'pending_expert_confirmation',
      intake_brief: intake_brief || null,
      participants: participants || [],
      scheduled_at: slot?.start_time || new Date(Date.now() + 86400000).toISOString(),
      reschedule_count: 0,
      created_at: new Date().toISOString(),
    };
    db.consultations.unshift(c);

    if (intake_brief?.options?.length) {
      db.consultationMatrices[cid] = {
        decision_question: intake_brief.decision_question || c.title,
        criteria: [
          { name: 'Long-Term Impact', weight: 40 },
          { name: 'Risk & Reversibility', weight: 30 },
          { name: 'Cost / Effort', weight: 30 },
        ],
        options: intake_brief.options.map((opt: string) => ({ name: opt, scores: [7, 7, 7] })),
      };
    }

    pushNotification(exp.id, 'New booking request', `${req.user!.name} booked "${c.title}".`);
    saveDB();
    res.status(201).json({ consultation: c });
  });

  router.put('/consultations/:id/confirm', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.consultations.find(x => String(x.id) === req.params.id);
    if (!c) { res.status(404).json({ error: 'Not found' }); return; }
    c.status = 'confirmed';
    pushNotification(c.user_id, 'Booking confirmed', `Your session "${c.title}" is confirmed.`);
    saveDB();
    res.json({ consultation: c });
  });

  router.post('/consultations/:id/start', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.consultations.find(x => String(x.id) === req.params.id);
    if (!c) { res.status(404).json({ error: 'Not found' }); return; }
    c.status = 'in_session';
    saveDB();
    res.json({ consultation: c });
  });

  router.post('/consultations/:id/complete', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.consultations.find(x => String(x.id) === req.params.id);
    if (!c) { res.status(404).json({ error: 'Not found' }); return; }
    c.status = 'completed';
    if (c.payment_status === 'held') {
      c.payment_status = 'released';
      const net = Math.round((Number(c.price || 0) * 0.8) * 100) / 100;
      const ew = db.wallets[c.expert_id] || { balance: 0, ledger: [] };
      ew.balance += net;
      ew.ledger.unshift({ id: genId(db), reason: `Escrow released: ${c.title}`, amount: net, created_at: new Date().toISOString() });
      db.wallets[c.expert_id] = ew;
      const exp = db.users.find(u => u.id === c.expert_id);
      if (exp) exp.total_earnings = (exp.total_earnings || 0) + net;
    }
    if (req.body.shared_notes) c.shared_notes = req.body.shared_notes;
    saveDB();
    res.json({ consultation: c });
  });

  router.put('/consultations/:id/reschedule', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.consultations.find(x => String(x.id) === req.params.id);
    const slot = db.consultationSlots.find(s => s.id === Number(req.body.new_slot_id));
    if (!c || !slot) { res.status(404).json({ error: 'Not found' }); return; }
    slot.status = 'booked';
    c.slot_id = slot.id;
    c.scheduled_at = slot.start_time;
    c.reschedule_count = (c.reschedule_count || 0) + 1;
    saveDB();
    res.json({ consultation: c });
  });

  router.put('/consultations/:id/cancel', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.consultations.find(x => String(x.id) === req.params.id);
    if (!c) { res.status(404).json({ error: 'Not found' }); return; }
    c.status = 'cancelled';
    c.cancel_reason = req.body.reason || 'User cancelled';
    if (c.payment_status === 'held') {
      c.payment_status = 'refunded';
      const w = db.wallets[c.user_id] || { balance: 0, ledger: [] };
      w.balance += Number(c.price || 0);
      w.ledger.unshift({ id: genId(db), reason: `Refund: ${c.title}`, amount: Number(c.price || 0), created_at: new Date().toISOString() });
      db.wallets[c.user_id] = w;
    }
    saveDB();
    res.json({ consultation: c });
  });

  router.post('/consultations/:id/review', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const c = db.consultations.find(x => String(x.id) === req.params.id);
    if (!c) { res.status(404).json({ error: 'Not found' }); return; }
    c.reviewed = true;
    db.reviews.unshift({
      id: genId(db),
      author_id: req.user!.id,
      author_name: req.user!.name,
      expert_id: c.expert_id,
      expert_name: c.expert_name,
      consultation_id: c.id,
      ...req.body,
      status: 'published',
      created_at: new Date().toISOString(),
    });
    saveDB();
    res.json({ ok: true });
  });

  router.post('/consultations/:id/tip', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const c = db.consultations.find(x => String(x.id) === req.params.id);
    const amount = Number(req.body.amount || 0);
    if (!c || amount <= 0) { res.status(400).json({ error: 'Invalid tip' }); return; }
    const w = db.wallets[req.user!.id] || { balance: 0, ledger: [] };
    if (w.balance < amount) { res.status(400).json({ error: 'Insufficient wallet balance' }); return; }
    w.balance -= amount;
    w.ledger.unshift({ id: genId(db), reason: `Tip for ${c.expert_name}`, amount: -amount, created_at: new Date().toISOString() });
    const ew = db.wallets[c.expert_id] || { balance: 0, ledger: [] };
    ew.balance += amount;
    ew.ledger.unshift({ id: genId(db), reason: `Client tip from ${req.user!.name}`, amount, created_at: new Date().toISOString() });
    db.wallets[c.expert_id] = ew;
    saveDB();
    res.json({ ok: true });
  });

  router.post('/consultations/:id/dispute', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const c = db.consultations.find(x => String(x.id) === req.params.id);
    if (!c) { res.status(404).json({ error: 'Not found' }); return; }
    c.disputed = true;
    c.status = 'disputed';
    db.consultationDisputes.unshift({
      id: genId(db),
      consultation_id: c.id,
      consultation_title: c.title,
      opener_id: req.user!.id,
      opener_name: req.user!.name,
      expert_id: c.expert_id,
      expert_name: c.expert_name,
      reason: req.body.reason || 'other',
      description: req.body.description || '',
      status: 'open',
      opened_at: new Date().toISOString(),
    });
    saveDB();
    res.status(201).json({ ok: true });
  });

  router.post('/packages/:id/purchase', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const pkg = db.consultationPackages.find(p => String(p.id) === req.params.id);
    if (!pkg) { res.status(404).json({ error: 'Package not found' }); return; }
    const exp = db.users.find(u => u.id === pkg.expert_id);
    db.userPackages.push({
      id: genId(db),
      user_id: req.user!.id,
      package_id: pkg.id,
      expert_id: pkg.expert_id,
      package_name: pkg.name,
      expert_name: exp?.name || 'Expert',
      sessions_total: pkg.sessions_count,
      sessions_remaining: pkg.sessions_count,
      expires_at: new Date(Date.now() + 90 * 86400000).toISOString(),
    });
    saveDB();
    res.json({ ok: true });
  });

  /* ==================== EXPERT ==================== */
  router.get('/experts/me/slots', requireAuth, (req: AuthedRequest, res) => {
    res.json({ slots: getDB().consultationSlots.filter(s => s.expert_id === req.user!.id) });
  });

  router.post('/experts/me/slots', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const incoming = Array.isArray(req.body.slots)
      ? req.body.slots
      : req.body.start_time
      ? [{ start: req.body.start_time, duration: req.body.duration_minutes, price: req.body.price, type: req.body.type }]
      : [];
    for (const s of incoming) {
      const dur = Number(s.duration || s.duration_minutes || 30);
      const startIso = s.start || s.start_time;
      const endIso = s.end || new Date(new Date(startIso).getTime() + dur * 60000).toISOString();
      db.consultationSlots.push({
        id: genId(db),
        expert_id: req.user!.id,
        start_time: startIso,
        end_time: endIso,
        duration_minutes: dur,
        price: Number(s.price || Math.round(((req.user!.hourly_rate || 100) * dur) / 60)),
        type: s.type || 'video',
        status: 'available',
      });
    }
    saveDB();
    res.status(201).json({ created: incoming.length });
  });

  router.delete('/experts/me/slots/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.consultationSlots = db.consultationSlots.filter(s => String(s.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.post('/experts/me/block-time', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    db.expertTimeOff.push({ id: genId(db), expert_id: req.user!.id, ...req.body });
    saveDB();
    res.json({ ok: true });
  });

  router.get('/experts/me/tiers', requireAuth, (req: AuthedRequest, res) => {
    res.json({ tiers: getDB().consultationTiers.filter(t => t.expert_id === req.user!.id) });
  });

  router.put('/experts/me/tiers', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    db.consultationTiers = db.consultationTiers.filter(t => t.expert_id !== req.user!.id);
    for (const t of req.body.tiers || []) {
      db.consultationTiers.push({ id: genId(db), expert_id: req.user!.id, ...t });
    }
    saveDB();
    res.json({ ok: true });
  });

  router.get('/experts/:id/slots', requireAuth, (req, res) => {
    res.json({ slots: getDB().consultationSlots.filter(s => String(s.expert_id) === req.params.id) });
  });

  router.get('/experts/:id/tiers', requireAuth, (req, res) => {
    res.json({ tiers: getDB().consultationTiers.filter(t => String(t.expert_id) === req.params.id) });
  });

  router.get('/experts/:id/packages', requireAuth, (req, res) => {
    res.json({ packages: getDB().consultationPackages.filter(p => String(p.expert_id) === req.params.id) });
  });

  router.get('/experts/:id/questions', requireAuth, (req, res) => {
    res.json({ questions: getDB().expertQuestions.filter(q => String(q.expert_id) === req.params.id) });
  });

  router.get('/expert/earnings', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const w = db.wallets[req.user!.id] || { balance: 0, ledger: [] };
    const paidOut = db.payouts.filter(p => p.expert_id === req.user!.id && p.status === 'paid').reduce((s, p) => s + p.amount, 0);
    res.json({
      summary: {
        total_earned: req.user!.total_earnings || 0,
        available_balance: w.balance,
        total_paid_out: paidOut,
      },
      ledger: w.ledger,
    });
  });

  router.get('/expert/withdrawals', requireAuth, (req: AuthedRequest, res) => {
    res.json({ payouts: getDB().payouts.filter(p => p.expert_id === req.user!.id) });
  });

  router.post('/expert/withdrawals', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const amount = Number(req.body.amount || 0);
    const w = db.wallets[req.user!.id] || { balance: 0, ledger: [] };
    if (amount < 50 || amount > w.balance) {
      res.status(400).json({ error: 'Amount must meet the minimum payout threshold (50 base units) and be within available balance.' });
      return;
    }
    w.balance -= amount;
    w.ledger.unshift({ id: genId(db), reason: `Withdrawal requested (${req.body.method})`, amount: -amount, created_at: new Date().toISOString() });
    db.payouts.unshift({
      id: genId(db),
      expert_id: req.user!.id,
      expert_name: req.user!.name,
      amount,
      method: req.body.method || 'bank_transfer',
      status: 'pending',
      created_at: new Date().toISOString(),
    });
    saveDB();
    res.status(201).json({ ok: true });
  });

  router.get('/expert/reviews', requireAuth, (req: AuthedRequest, res) => {
    res.json({ reviews: getDB().reviews.filter(r => r.expert_id === req.user!.id) });
  });

  router.post('/expert/reviews/:id/reply', requireAuth, (req, res) => {
    const db = getDB();
    const r = db.reviews.find(x => String(x.id) === req.params.id);
    if (r) { r.reply = req.body.reply; saveDB(); }
    res.json({ ok: true });
  });

  router.get('/expert/availability', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    res.json({ availability: db.expertAvailability[req.user!.id] || [] });
  });

  router.put('/expert/availability', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    db.expertAvailability[req.user!.id] = req.body.availability || [];
    saveDB();
    res.json({ ok: true });
  });

  router.get('/expert/time-off', requireAuth, (req: AuthedRequest, res) => {
    res.json({ timeOff: getDB().expertTimeOff.filter(t => t.expert_id === req.user!.id) });
  });

  router.get('/expert/dashboard-stats', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const mine = db.consultations.filter(c => c.expert_id === req.user!.id);
    res.json({ stats: { total_consultations: mine.length } });
  });

  router.get('/expert/portfolio', requireAuth, (req: AuthedRequest, res) => {
    res.json({ items: getDB().expertPortfolio.filter(p => p.expert_id === req.user!.id) });
  });

  router.post('/expert/portfolio', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const item = { id: genId(db), expert_id: req.user!.id, ...req.body, created_at: new Date().toISOString() };
    db.expertPortfolio.unshift(item);
    saveDB();
    res.status(201).json({ item });
  });

  router.delete('/expert/portfolio/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.expertPortfolio = db.expertPortfolio.filter(p => String(p.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/expert/questions', requireAuth, (req: AuthedRequest, res) => {
    res.json({ questions: getDB().expertQuestions.filter(q => q.expert_id === req.user!.id) });
  });

  router.put('/expert/questions/:id/answer', requireAuth, (req, res) => {
    const db = getDB();
    const q = db.expertQuestions.find(x => String(x.id) === req.params.id);
    if (q) { q.answer = req.body.answer; q.answered_at = new Date().toISOString(); saveDB(); }
    res.json({ ok: true });
  });

  router.put('/expert/profile', requireAuth, (req: AuthedRequest, res) => {
    const {
      specialization,
      hourly_rate,
      bio,
      domain_category,
      subfields,
      languages,
      decision_frameworks,
      credentials,
      instant_available,
    } = req.body || {};
    if (specialization !== undefined) req.user!.specialization = specialization;
    if (hourly_rate !== undefined) req.user!.hourly_rate = Number(hourly_rate);
    if (bio !== undefined) req.user!.bio = bio;
    if (domain_category !== undefined) req.user!.domain_category = domain_category;
    if (Array.isArray(subfields)) req.user!.subfields = subfields;
    if (Array.isArray(languages)) req.user!.languages = languages;
    if (Array.isArray(decision_frameworks)) req.user!.decision_frameworks = decision_frameworks;
    if (Array.isArray(credentials)) req.user!.credentials = credentials;
    if (instant_available !== undefined) req.user!.instant_available = Boolean(instant_available);
    saveDB();
    res.json({ user: sanitizeUser(req.user!) });
  });

  router.get('/expert/assignments', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const myCourseIds = new Set(db.courses.filter(c => c.expert_id === req.user!.id).map(c => c.id));
    const list = db.assignmentSubmissions
      .filter(s => req.user!.role === 'admin' || myCourseIds.has(s.course_id))
      .map(s => {
        const lesson = db.courseLessons.find(l => l.id === s.lesson_id);
        const course = db.courses.find(c => c.id === s.course_id);
        return { ...s, lesson_title: lesson?.title || 'Assignment', course_title: course?.title || 'Course' };
      });
    res.json({ submissions: list });
  });

  router.put('/expert/assignments/:id/grade', requireAuth, (req, res) => {
    const db = getDB();
    const sub = db.assignmentSubmissions.find(s => String(s.id) === req.params.id);
    if (!sub) { res.status(404).json({ error: 'Submission not found' }); return; }
    sub.score = Number(req.body.score ?? 90);
    sub.feedback = String(req.body.feedback || 'Great work.');
    sub.status = 'graded';
    sub.graded_at = new Date().toISOString();
    saveDB();
    res.json({ submission: sub });
  });

  router.get('/expert/consultation-analytics', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const mine = db.consultations.filter(c => c.expert_id === req.user!.id);
    res.json({
      stats: {
        completed_sessions: mine.filter(c => c.status === 'completed').length,
        unique_clients: new Set(mine.map(c => c.user_id)).size,
        avg_duration: mine.length ? mine.reduce((s, c) => s + (c.duration_minutes || 30), 0) / mine.length : 0,
        cancelled: mine.filter(c => c.status === 'cancelled').length,
      },
      peak_hours: [{ hr: 10, c: 6 }, { hr: 14, c: 9 }, { hr: 16, c: 5 }],
    });
  });

  router.get('/expert/course-analytics', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const mine = db.courses.filter(c => c.expert_id === req.user!.id);
    const totalEnrollments = mine.reduce((s, c) => s + (c.enrolled_count || 0), 0);
    res.json({
      totalEnrollments,
      avgCompletion: 74,
      avgRating: 4.88,
      revenue30d: mine.reduce((s, c) => s + ((c.enrolled_count || 0) * (c.price || 0) * 0.2), 0),
      enrollmentTrend: [
        { label: 'W1', value: 18 }, { label: 'W2', value: 29 }, { label: 'W3', value: 44 }, { label: 'W4', value: 58 },
      ],
      courses: mine.map(c => ({
        id: c.id,
        title: c.title,
        enrolled: c.enrolled_count || 0,
        completed: Math.round((c.enrolled_count || 0) * 0.72),
        avg_progress: 74,
        completion_pct: 72,
        avg_rating: c.average_rating || 4.8,
        revenue: (c.enrolled_count || 0) * (c.price || 0),
      })),
    });
  });

  router.post('/expert/courses', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const c = {
      id: genId(db),
      ...req.body,
      expert_id: req.user!.id,
      expert_name: req.user!.name,
      enrolled_count: 0,
      lesson_count: 0,
      average_rating: 0,
      status: 'draft',
    };
    db.courses.unshift(c);
    saveDB();
    res.status(201).json({ course: c });
  });

  router.put('/expert/courses/:id', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.courses.find(x => String(x.id) === req.params.id);
    if (c) { Object.assign(c, req.body); saveDB(); }
    res.json({ course: c });
  });

  router.delete('/expert/courses/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.courses = db.courses.filter(c => String(c.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.post('/expert/courses/:id/modules', requireAuth, (req, res) => {
    const db = getDB();
    const cid = Number(req.params.id);
    const pos = db.courseModules.filter(m => m.course_id === cid).length + 1;
    const mod = { id: genId(db), course_id: cid, position: pos, ...req.body };
    db.courseModules.push(mod);
    saveDB();
    res.status(201).json({ module: mod });
  });

  router.delete('/expert/courses/:courseId/modules/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.courseModules = db.courseModules.filter(m => String(m.id) !== req.params.id);
    db.courseLessons = db.courseLessons.filter(l => String(l.module_id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.post('/expert/courses/:id/lessons', requireAuth, (req, res) => {
    const db = getDB();
    const cid = Number(req.params.id);
    const lesson = { id: genId(db), course_id: cid, ...req.body };
    db.courseLessons.push(lesson);
    const c = db.courses.find(x => x.id === cid);
    if (c) c.lesson_count = db.courseLessons.filter(l => l.course_id === cid).length;
    saveDB();
    res.status(201).json({ lesson });
  });

  router.put('/expert/lessons/:id', requireAuth, (req, res) => {
    const db = getDB();
    const l = db.courseLessons.find(x => String(x.id) === req.params.id);
    if (l) { Object.assign(l, req.body); saveDB(); }
    res.json({ lesson: l });
  });

  router.delete('/expert/courses/:courseId/lessons/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.courseLessons = db.courseLessons.filter(l => String(l.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  /* ==================== ADMIN ==================== */
  router.get('/admin/users', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ users: getDB().users.map(sanitizeUser) });
  });

  router.put('/admin/users/:id/approve', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDB();
    const u = db.users.find(x => String(x.id) === req.params.id);
    if (u) {
      u.status = 'active';
      pushNotification(u.id, 'Account approved', 'Your ExpertHub account is now active.');
      pushAudit('user.approved', 'user', u.id, req.user!.name);
      saveDB();
    }
    res.json({ ok: true });
  });

  router.put('/admin/users/:id/suspend', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDB();
    const u = db.users.find(x => String(x.id) === req.params.id);
    if (u) { u.status = 'suspended'; pushAudit('user.suspended', 'user', u.id, req.user!.name); saveDB(); }
    res.json({ ok: true });
  });

  router.put('/admin/users/:id/reject', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
    const db = getDB();
    const u = db.users.find(x => String(x.id) === req.params.id);
    if (u) { u.status = 'rejected'; pushAudit('user.rejected', 'user', u.id, req.user!.name); saveDB(); }
    res.json({ ok: true });
  });

  router.put('/admin/users/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const u = db.users.find(x => String(x.id) === req.params.id);
    if (u) { Object.assign(u, req.body); saveDB(); }
    res.json({ ok: true });
  });

  router.delete('/admin/users/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    db.users = db.users.filter(u => String(u.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/admin/experts', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ experts: getDB().users.filter(u => u.role === 'expert').map(sanitizeUser) });
  });

  router.post('/admin/experts/create', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const temp = crypto.randomBytes(5).toString('hex');
    const exp: UserRecord = {
      id: genId(db),
      name: req.body.name,
      email: req.body.email,
      password_hash: hashPassword(temp),
      role: 'expert',
      status: 'active',
      phone: req.body.phone,
      specialization: req.body.specialization,
      hourly_rate: Number(req.body.hourly_rate || 80),
      bio: req.body.bio,
      average_rating: 0,
      total_earnings: 0,
      verified_badge: true,
      created_at: new Date().toISOString(),
    };
    db.users.push(exp);
    saveDB();
    res.status(201).json({ expert: sanitizeUser(exp), temp_password: temp });
  });

  router.post('/admin/experts/:id/verify-badge', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const exp = db.users.find(u => String(u.id) === req.params.id);
    if (exp) { exp.verified_badge = true; saveDB(); }
    res.json({ ok: true });
  });

  router.get('/admin/analytics', requireAuth, requireRole('admin'), (_req, res) => {
    const db = getDB();
    const totalRev = db.transactions.reduce((s, t) => s + Number(t.amount || 0), 0);
    const byRole = ['admin', 'expert', 'institution', 'learner'].map(r => ({
      role: r,
      c: db.users.filter(u => u.role === r).length,
    }));
    res.json({
      totals: {
        total_users: db.users.length,
        total_revenue: totalRev,
        published_courses: db.courses.filter(c => c.status === 'published').length,
        published_events: db.events.length,
      },
      usersByMonth: [
        { ym: '2026-12', c: db.users.length },
        { ym: '2026-11', c: Math.max(1, db.users.length - 2) },
        { ym: '2026-10', c: Math.max(1, db.users.length - 4) },
        { ym: '2026-09', c: Math.max(1, db.users.length - 6) },
      ],
      revenueByMonth: [
        { ym: '2026-12', total: totalRev },
        { ym: '2026-11', total: 4280 },
        { ym: '2026-10', total: 3620 },
        { ym: '2026-09', total: 2940 },
      ],
      usersByRole: byRole,
      topExperts: db.users.filter(u => u.role === 'expert').sort((a, b) => (b.total_earnings || 0) - (a.total_earnings || 0)).slice(0, 5).map(sanitizeUser),
    });
  });

  router.get('/admin/consultation-analytics', requireAuth, requireRole('admin'), (_req, res) => {
    const db = getDB();
    const list = db.consultations;
    const avgPrice = list.length ? list.reduce((s, c) => s + Number(c.price || 0), 0) / list.length : 0;
    res.json({
      totals: {
        total: list.length,
        completed: list.filter(c => c.status === 'completed').length,
        avg_price: avgPrice,
        no_shows: list.filter(c => c.status === 'no_show').length,
      },
      byStatus: [
        { label: 'Confirmed', value: list.filter(c => c.status === 'confirmed').length },
        { label: 'Completed', value: list.filter(c => c.status === 'completed').length },
        { label: 'Pending', value: list.filter(c => c.status.includes('pending')).length },
        { label: 'Cancelled', value: list.filter(c => c.status === 'cancelled').length },
      ],
      topExperts: db.users.filter(u => u.role === 'expert').map(e => ({
        name: e.name,
        consultations: list.filter(c => c.expert_id === e.id).length,
        avg_rating: e.average_rating || 0,
        total_earnings: e.total_earnings || 0,
      })),
      cancellation_reasons: [],
    });
  });

  router.get('/admin/transactions', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ transactions: getDB().transactions });
  });

  router.get('/admin/payouts', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ payouts: getDB().payouts });
  });

  router.put('/admin/payouts/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const p = db.payouts.find(x => String(x.id) === req.params.id);
    if (p) { Object.assign(p, req.body); saveDB(); }
    res.json({ ok: true });
  });

  router.get('/admin/refunds', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ refunds: getDB().userRefunds });
  });

  router.put('/admin/refunds/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const r = db.userRefunds.find(x => String(x.id) === req.params.id);
    if (r) {
      r.status = req.body.status;
      if (r.status === 'approved') {
        const w = db.wallets[r.user_id] || { balance: 0, ledger: [] };
        w.balance += Number(r.amount || 0);
        w.ledger.unshift({ id: genId(db), reason: `Course refund: ${r.course_title}`, amount: Number(r.amount || 0), created_at: new Date().toISOString() });
        db.wallets[r.user_id] = w;
      }
      saveDB();
    }
    res.json({ ok: true });
  });

  router.get('/admin/coupons', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ coupons: getDB().coupons });
  });

  router.post('/admin/coupons', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const c = { id: genId(db), ...req.body, used_count: 0, active: true };
    db.coupons.unshift(c);
    saveDB();
    res.status(201).json({ coupon: c });
  });

  router.put('/admin/coupons/:id/toggle', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const c = db.coupons.find(x => String(x.id) === req.params.id);
    if (c) { c.active = !c.active; saveDB(); }
    res.json({ ok: true });
  });

  router.delete('/admin/coupons/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    db.coupons = db.coupons.filter(c => String(c.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/admin/claims', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ claims: getDB().claims });
  });

  router.put('/admin/claims/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const c = db.claims.find(x => String(x.id) === req.params.id);
    if (c) { Object.assign(c, req.body); saveDB(); }
    res.json({ ok: true });
  });

  router.get('/admin/tickets', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ tickets: getDB().tickets });
  });

  router.put('/admin/tickets/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const t = db.tickets.find(x => String(x.id) === req.params.id);
    if (t) { Object.assign(t, req.body); saveDB(); }
    res.json({ ok: true });
  });

  router.get('/admin/reviews', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ reviews: getDB().reviews });
  });

  router.put('/admin/reviews/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const r = db.reviews.find(x => String(x.id) === req.params.id);
    if (r) { Object.assign(r, req.body); saveDB(); }
    res.json({ ok: true });
  });

  router.get('/admin/audit-logs', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ logs: getDB().auditLogs });
  });

  router.get('/admin/disputes', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ disputes: getDB().consultationDisputes });
  });

  router.put('/admin/disputes/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const d = db.consultationDisputes.find(x => String(x.id) === req.params.id);
    if (d) { Object.assign(d, req.body); saveDB(); }
    res.json({ ok: true });
  });

  router.post('/admin/events', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const ev = { id: genId(db), ...req.body, registered_count: 0 };
    db.events.unshift(ev);
    saveDB();
    res.status(201).json({ event: ev });
  });

  router.put('/admin/events/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const ev = db.events.find(x => String(x.id) === req.params.id);
    if (ev) { Object.assign(ev, req.body); saveDB(); }
    res.json({ event: ev });
  });

  router.delete('/admin/events/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    db.events = db.events.filter(e => String(e.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/admin/institutions', requireAuth, requireRole('admin'), (_req, res) => {
    res.json({ institutions: getDB().institutions });
  });

  router.post('/admin/institutions', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const inst = { id: genId(db), ...req.body, programme_count: 0, status: req.body.status || 'active', created_at: new Date().toISOString() };
    db.institutions.unshift(inst);
    saveDB();
    res.status(201).json({ institution: inst });
  });

  router.put('/admin/institutions/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const inst = db.institutions.find(x => String(x.id) === req.params.id);
    if (inst) { Object.assign(inst, req.body); saveDB(); }
    res.json({ institution: inst });
  });

  router.put('/admin/institutions/:id/approve', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const inst = db.institutions.find(x => String(x.id) === req.params.id);
    if (inst) {
      inst.status = 'active';
      const u = db.users.find(x => x.institution_id === inst.id);
      if (u) u.status = 'active';
      saveDB();
    }
    res.json({ ok: true });
  });

  router.put('/admin/institutions/:id/reject', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const inst = db.institutions.find(x => String(x.id) === req.params.id);
    if (inst) { inst.status = 'rejected'; saveDB(); }
    res.json({ ok: true });
  });

  router.put('/admin/institutions/:id/suspend', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const inst = db.institutions.find(x => String(x.id) === req.params.id);
    if (inst) { inst.status = 'suspended'; saveDB(); }
    res.json({ ok: true });
  });

  router.delete('/admin/institutions/:id', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    db.institutions = db.institutions.filter(i => String(i.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.post('/admin/institutions/:id/ops-manager', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const inst = db.institutions.find(x => String(x.id) === req.params.id);
    const temp = crypto.randomBytes(5).toString('hex');
    if (inst) {
      inst.ops_manager_name = req.body.name;
      inst.ops_manager_email = req.body.email;
      db.users.push({
        id: genId(db),
        name: req.body.name,
        email: req.body.email,
        password_hash: hashPassword(temp),
        role: 'institution',
        status: 'active',
        institution_id: inst.id,
        institution_name: inst.name,
        institution_role: 'operations_manager',
        created_at: new Date().toISOString(),
      });
      saveDB();
    }
    res.json({ temp_password: temp });
  });

  router.post('/admin/notifications/broadcast', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    const { title, message, audience = 'all' } = req.body || {};
    const targets = db.users.filter(u =>
      audience === 'all' ||
      (audience === 'experts' && u.role === 'expert') ||
      (audience === 'learners' && u.role === 'learner') ||
      (audience === 'institutions' && u.role === 'institution') ||
      (audience === 'admins' && u.role === 'admin')
    );
    for (const t of targets) pushNotification(t.id, title, message);
    saveDB();
    res.json({ sent: targets.length });
  });

  router.put('/admin/settings', requireAuth, requireRole('admin'), (req, res) => {
    const db = getDB();
    Object.assign(db.platformSettings, req.body.settings || {});
    saveDB();
    res.json({ settings: db.platformSettings });
  });

  /* ==================== INSTITUTION ==================== */
  router.get('/institution/me', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const inst = db.institutions.find(i => i.id === (req.user!.institution_id || 1)) || db.institutions[0];
    res.json({ institution: inst });
  });

  router.put('/institution/profile', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const inst = db.institutions.find(i => i.id === (req.user!.institution_id || 1));
    if (inst) { Object.assign(inst, req.body); saveDB(); }
    res.json({ institution: inst });
  });

  router.get('/institution/stats', requireAuth, (_req, res) => {
    const db = getDB();
    const avgComp = db.institutionEnrollments.length
      ? Math.round(db.institutionEnrollments.reduce((s, e) => s + Number(e.progress || 0), 0) / db.institutionEnrollments.length)
      : 0;
    const expiring = db.institutionCertificates.filter(c => {
      if (!c.expires_at || c.revoked) return false;
      const days = (new Date(c.expires_at).getTime() - Date.now()) / 86400000;
      return days > 0 && days < 90;
    }).length;
    res.json({
      stats: {
        totalTrainees: db.users.filter(u => u.role === 'learner' && u.institution_id === 1).length,
        avgCompletionRate: avgComp,
        attendanceRate: 91,
        avgScore: 86,
        pendingApprovals: db.institutionApprovals.filter(a => a.status === 'pending').length,
        expiringCertificates: expiring,
        upcomingSessions: db.institutionSessions.filter(s => s.status === 'scheduled'),
        auditLog: db.auditLogs,
      },
    });
  });

  router.get('/institution/analytics', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({
      overview: {
        activeTrainees: db.institutionEnrollments.length,
        activeTraineesChange: 14,
        completionRate: 74,
        completionTarget: 80,
        avgScore: 86,
        certificatesIssued: db.institutionCertificates.length,
        certificatesExpiring: 1,
        budgetUtilisation: 69,
        atRiskTrainees: db.wellnessAlerts.length,
      },
      trends: {
        enrollment: [{ label: 'W1', value: 18 }, { label: 'W2', value: 32 }, { label: 'W3', value: 54 }, { label: 'W4', value: 78 }],
        completion: [{ label: 'W1', value: 11 }, { label: 'W2', value: 24 }, { label: 'W3', value: 42 }, { label: 'W4', value: 64 }],
        revenue: [{ label: 'Sep', value: 14200 }, { label: 'Oct', value: 18400 }, { label: 'Nov', value: 22100 }, { label: 'Dec', value: 27900 }],
      },
      programmeMix: [
        { label: 'Security', value: 28 },
        { label: 'Engineering', value: 31 },
        { label: 'Governance', value: 24 },
      ],
      cohortPerformance: db.cohorts.map(c => ({
        name: c.name,
        programme_title: c.programme_title,
        enrolled: c.trainee_count,
        avg_progress: c.id === 1 ? 72 : 84,
        avg_score: c.id === 1 ? 85 : 89,
        attendance_pct: 91,
        completion_pct: c.id === 1 ? 68 : 79,
      })),
      instructorPerformance: db.users.filter(u => u.role === 'expert').slice(0, 3).map(u => ({
        name: u.name,
        programmes: 2,
        sessions: 12,
        avg_rating: u.average_rating,
        attendance_delta: 8,
        utilisation: 82,
      })),
      campusPerformance: db.campuses.map(c => ({
        campus_name: c.name,
        active_trainees: c.trainee_count,
        programmes: c.programme_count,
        avg_progress: c.id === 1 ? 81 : 72,
        completion_rate: c.id === 1 ? 77 : 68,
      })),
    });
  });

  router.get('/institution/branding', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    res.json({ branding: db.institutionBranding[req.user!.institution_id || 1] || {} });
  });

  router.put('/institution/branding', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const id = req.user!.institution_id || 1;
    const parsed = parseMultipartSimple(req);
    const fields = Object.keys(parsed.fields).length ? parsed.fields : (req.body || {});
    db.institutionBranding[id] = { ...(db.institutionBranding[id] || {}), ...fields };
    saveDB();
    res.json({ branding: db.institutionBranding[id] });
  });

  router.get('/institution/campuses', requireAuth, (_req, res) => {
    res.json({ campuses: getDB().campuses });
  });

  router.post('/institution/campuses', requireAuth, (req, res) => {
    const db = getDB();
    const c = { id: genId(db), institution_id: 1, ...req.body, trainee_count: 0, programme_count: 0, sessions_per_month: 0, status: 'active' };
    db.campuses.push(c);
    saveDB();
    res.status(201).json({ campus: c });
  });

  router.put('/institution/campuses/:id', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.campuses.find(x => String(x.id) === req.params.id);
    if (c) { Object.assign(c, req.body); saveDB(); }
    res.json({ campus: c });
  });

  router.delete('/institution/campuses/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.campuses = db.campuses.filter(c => String(c.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/programmes', requireAuth, (req, res) => {
    const db = getDB();
    const instId = Number(req.query.institution_id || 0);
    const list = db.programmes.map((p) => {
      const inst = db.institutions.find((i) => i.id === Number(p.institution_id || 1));
      return {
        ...p,
        institution_name: inst?.name || 'Acme Corp Academy',
        sector: inst?.sector || 'Corporate & Enterprise',
      };
    });
    res.json({ programmes: instId ? list.filter((p) => Number(p.institution_id) === instId) : list });
  });

  router.post('/institution/programmes', requireAuth, (req, res) => {
    const db = getDB();
    const instId = Number(req.body.institution_id || 1);
    const inst = db.institutions.find((i) => i.id === instId);
    const p = {
      id: genId(db),
      institution_id: instId,
      institution_name: inst?.name || 'Acme Corp Academy',
      enrolled_count: 0,
      status: 'active',
      ...req.body,
    };
    db.programmes.unshift(p);
    if (inst) inst.programme_count = (inst.programme_count || 0) + 1;
    saveDB();
    res.status(201).json({ programme: p });
  });

  router.put('/institution/programmes/:id', requireAuth, (req, res) => {
    const db = getDB();
    const p = db.programmes.find(x => String(x.id) === req.params.id);
    if (p) { Object.assign(p, req.body); saveDB(); }
    res.json({ programme: p });
  });

  router.delete('/institution/programmes/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.programmes = db.programmes.filter(p => String(p.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/programmes/:id/modules', requireAuth, (req, res) => {
    const db = getDB();
    res.json({ modules: db.programmeModules.filter(m => String(m.programme_id) === req.params.id) });
  });

  router.post('/institution/programmes/:id/modules', requireAuth, (req, res) => {
    const db = getDB();
    const pid = Number(req.params.id);
    const pos = db.programmeModules.filter(m => m.programme_id === pid).length + 1;
    const mod = { id: genId(db), programme_id: pid, position: pos, ...req.body };
    db.programmeModules.push(mod);
    saveDB();
    res.status(201).json({ module: mod });
  });

  router.put('/institution/programmes/modules/:id', requireAuth, (req, res) => {
    const db = getDB();
    const mod = db.programmeModules.find(m => String(m.id) === req.params.id);
    if (mod) { Object.assign(mod, req.body); saveDB(); }
    res.json({ module: mod });
  });

  router.delete('/institution/programmes/:programmeId/modules/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.programmeModules = db.programmeModules.filter(m => String(m.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/cohorts', requireAuth, (_req, res) => {
    res.json({ cohorts: getDB().cohorts });
  });

  router.post('/institution/cohorts', requireAuth, (req, res) => {
    const db = getDB();
    const prog = db.programmes.find(p => p.id === Number(req.body.programme_id));
    const inst = db.users.find(u => u.id === Number(req.body.instructor_id));
    const c = {
      id: genId(db),
      institution_id: 1,
      ...req.body,
      programme_title: prog?.title || '',
      instructor_name: inst?.name || 'Unassigned',
      trainee_count: 0,
    };
    db.cohorts.unshift(c);
    saveDB();
    res.status(201).json({ cohort: c });
  });

  router.put('/institution/cohorts/:id', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.cohorts.find(x => String(x.id) === req.params.id);
    if (c) { Object.assign(c, req.body); saveDB(); }
    res.json({ cohort: c });
  });

  router.delete('/institution/cohorts/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.cohorts = db.cohorts.filter(c => String(c.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/cohorts/:id/waitlist', requireAuth, (req, res) => {
    res.json({ waitlist: getDB().cohortWaitlist.filter(w => String(w.cohort_id) === req.params.id) });
  });

  router.get('/institution/trainees', requireAuth, (_req, res) => {
    const db = getDB();
    const trainees = db.users.filter(u => u.role === 'learner' && u.institution_id === 1).map(u => {
      const enr = db.institutionEnrollments.find(e => e.user_id === u.id);
      return {
        ...sanitizeUser(u),
        programme_title: enr?.programme_title || '',
        cohort_name: enr?.cohort_name || '',
        progress: enr?.progress || 0,
        latest_enrollment_id: enr?.id,
      };
    });
    res.json({ trainees, total: trainees.length });
  });

  router.get('/institution/trainees/imports', requireAuth, (_req, res) => {
    res.json({ imports: getDB().traineeImports });
  });

  router.post('/institution/trainees/import', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const parsed = parseMultipartSimple(req);
    const csv = parsed.fileText || String(req.body.csv || '');
    const lines = csv.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      res.status(400).json({ error: 'CSV must include header row and at least one trainee row' });
      return;
    }
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    let success = 0;
    const errors: Array<{ row: number; error: string; email?: string }> = [];

    for (let i = 1; i < lines.length; i += 1) {
      const cols = lines[i].split(',').map(c => c.trim());
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => { row[h] = cols[idx] || ''; });
      if (!row.name || !row.email) {
        errors.push({ row: i + 1, error: 'Missing name or email', email: row.email });
        continue;
      }
      if (!db.users.some(u => u.email.toLowerCase() === row.email.toLowerCase())) {
        db.users.push({
          id: genId(db),
          name: row.name,
          email: row.email,
          password_hash: hashPassword('learner123'),
          role: 'learner',
          status: 'active',
          department: row.department || 'General',
          job_title: row.job_title || 'Trainee',
          employee_id: row.employee_id || '',
          cost_centre: row.cost_centre || '',
          institution_id: 1,
          lifecycle_status: 'active',
          created_at: new Date().toISOString(),
        });
      }
      success += 1;
    }

    db.traineeImports.unshift({
      id: genId(db),
      filename: parsed.fileName || 'import.csv',
      imported_by_name: req.user!.name,
      total_rows: lines.length - 1,
      success_count: success,
      error_count: errors.length,
      status: 'completed',
      created_at: new Date().toISOString(),
    });
    saveDB();
    res.json({ total: lines.length - 1, success, errors });
  });

  router.post('/institution/trainees/invite', requireAuth, (req, res) => {
    const db = getDB();
    const email = (req.body.emails || [])[0] || req.body.email;
    const name = req.body.name || email;
    if (email && !db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      const uid = genId(db);
      db.users.push({
        id: uid,
        name,
        email,
        password_hash: hashPassword('learner123'),
        role: 'learner',
        status: 'active',
        department: req.body.department,
        job_title: req.body.job_title,
        employee_id: req.body.employee_id,
        cost_centre: req.body.cost_centre,
        institution_id: 1,
        lifecycle_status: 'invited',
        created_at: new Date().toISOString(),
      });
      if (req.body.programme_id) {
        const p = db.programmes.find(x => x.id === Number(req.body.programme_id));
        db.institutionEnrollments.push({
          id: genId(db),
          institution_id: 1,
          user_id: uid,
          trainee_name: name,
          name,
          email,
          department: req.body.department || '',
          programme_id: Number(req.body.programme_id),
          programme_title: p?.title || '',
          progress: 0,
          status: 'active',
          lifecycle_status: 'active',
          enrolled_at: new Date().toISOString(),
        });
      }
      saveDB();
    }
    res.json({ ok: true });
  });

  router.get('/institution/trainees/:id', requireAuth, (req, res) => {
    const db = getDB();
    const tid = Number(req.params.id);
    const trainee = db.users.find(u => u.id === tid);
    if (!trainee) { res.status(404).json({ error: 'Trainee not found' }); return; }
    res.json({
      trainee: sanitizeUser(trainee),
      enrollments: db.institutionEnrollments.filter(e => e.user_id === tid),
      certificates: db.institutionCertificates.filter(c => c.trainee_id === tid),
      skills: db.skillAssessments
        .filter(s => s.trainee_id === tid)
        .map(s => {
          const sk = db.institutionSkills.find(x => x.id === s.skill_id);
          return { ...s, skill_name: sk?.name, category: sk?.category };
        }),
    });
  });

  router.get('/institution/instructors', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({
      instructors: db.users
        .filter(u => u.role === 'expert' && u.status === 'active')
        .map(u => ({ ...sanitizeUser(u), programme_count: db.cohorts.filter(c => c.instructor_id === u.id).length })),
    });
  });

  router.post('/institution/instructors', requireAuth, (req, res) => {
    const db = getDB();
    const exp = db.users.find(u => u.id === Number(req.body.expert_id));
    if (exp) {
      db.instructorContracts.push({
        id: genId(db),
        institution_id: 1,
        instructor_id: exp.id,
        instructor_name: exp.name,
        programme_title: 'Assigned Faculty',
        rate: exp.hourly_rate || 100,
        start_date: new Date().toISOString(),
        end_date: new Date(Date.now() + 90 * 86400000).toISOString(),
        status: 'active',
      });
      saveDB();
    }
    res.json({ ok: true });
  });

  router.get('/institution/enrollments', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({ enrollments: db.institutionEnrollments, total: db.institutionEnrollments.length });
  });

  router.post('/institution/enrollments', requireAuth, (req, res) => {
    const db = getDB();
    const u = db.users.find(x => x.id === Number(req.body.user_id));
    const p = db.programmes.find(x => x.id === Number(req.body.programme_id));
    const c = db.cohorts.find(x => x.id === Number(req.body.cohort_id));
    if (u) {
      db.institutionEnrollments.push({
        id: genId(db),
        institution_id: 1,
        user_id: u.id,
        trainee_name: u.name,
        name: u.name,
        email: u.email,
        department: u.department || '',
        programme_id: p?.id,
        programme_title: p?.title || '',
        cohort_id: c?.id,
        cohort_name: c?.name || '',
        progress: 0,
        status: 'active',
        lifecycle_status: 'active',
        enrolled_at: new Date().toISOString(),
      });
      db.cohortWaitlist = db.cohortWaitlist.filter(w => !(w.user_id === u.id && w.cohort_id === c?.id));
      saveDB();
    }
    res.status(201).json({ ok: true });
  });

  router.put('/institution/enrollments/:id/approve', requireAuth, (req, res) => {
    const db = getDB();
    const e = db.institutionEnrollments.find(x => String(x.id) === req.params.id);
    if (e) { e.status = 'active'; e.lifecycle_status = 'active'; saveDB(); }
    res.json({ ok: true });
  });

  router.put('/institution/enrollments/:id/reject', requireAuth, (req, res) => {
    const db = getDB();
    const e = db.institutionEnrollments.find(x => String(x.id) === req.params.id);
    if (e) { e.status = 'withdrawn'; e.lifecycle_status = 'withdrawn'; saveDB(); }
    res.json({ ok: true });
  });

  router.put('/institution/enrollments/:id/transfer', requireAuth, (req, res) => {
    const db = getDB();
    const e = db.institutionEnrollments.find(x => String(x.id) === req.params.id);
    const c = db.cohorts.find(x => x.id === Number(req.body.cohort_id));
    if (e && c) { e.cohort_id = c.id; e.cohort_name = c.name; saveDB(); }
    res.json({ ok: true });
  });

  router.put('/institution/enrollments/:id/notes', requireAuth, (req, res) => {
    const db = getDB();
    const e = db.institutionEnrollments.find(x => String(x.id) === req.params.id);
    const u = db.users.find(x => x.id === (e?.user_id || Number(req.params.id)));
    if (e) e.at_risk = Boolean(req.body.at_risk);
    if (u) {
      u.at_risk = Boolean(req.body.at_risk);
      u.accessibility_notes = req.body.accessibility_notes;
      u.internal_notes = req.body.internal_notes;
    }
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/sessions', requireAuth, (_req, res) => {
    res.json({ sessions: getDB().institutionSessions });
  });

  router.post('/institution/sessions', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.cohorts.find(x => x.id === Number(req.body.cohort_id));
    const inst = db.users.find(u => u.id === Number(req.body.instructor_id));
    const s = {
      id: genId(db),
      institution_id: 1,
      ...req.body,
      cohort_name: c?.name || '',
      instructor_name: inst?.name || 'Unassigned',
      status: 'scheduled',
      present_count: 0,
      total_count: c?.trainee_count || 0,
    };
    db.institutionSessions.unshift(s);
    saveDB();
    res.status(201).json({ session: s });
  });

  router.put('/institution/sessions/:id', requireAuth, (req, res) => {
    const db = getDB();
    const s = db.institutionSessions.find(x => String(x.id) === req.params.id);
    if (s) { Object.assign(s, req.body); saveDB(); }
    res.json({ session: s });
  });

  router.delete('/institution/sessions/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.institutionSessions = db.institutionSessions.filter(s => String(s.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/sessions/:id/attendance', requireAuth, (req, res) => {
    const db = getDB();
    const s = db.institutionSessions.find(x => String(x.id) === req.params.id);
    if (!s) { res.status(404).json({ error: 'Session not found' }); return; }
    const trainees = db.users
      .filter(u => u.role === 'learner' && u.institution_id === 1)
      .map(u => {
        const rec = db.sessionAttendance.find(a => a.session_id === s.id && a.trainee_id === u.id);
        return { id: u.id, name: u.name, email: u.email, status: rec?.status || 'present', excuse_reason: rec?.excuse_reason || '' };
      });
    res.json({ session: s, trainees });
  });

  router.put('/institution/sessions/:id/attendance', requireAuth, (req, res) => {
    const db = getDB();
    const sid = Number(req.params.id);
    db.sessionAttendance = db.sessionAttendance.filter(a => a.session_id !== sid);
    const records = req.body.records || [];
    for (const r of records) {
      db.sessionAttendance.push({ session_id: sid, ...r });
    }
    const s = db.institutionSessions.find(x => x.id === sid);
    if (s) {
      s.present_count = records.filter((r: any) => r.status === 'present' || r.status === 'late').length;
      s.total_count = records.length;
    }
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/sessions/:id/ics', (req, res) => {
    const db = getDB();
    const s = db.institutionSessions.find(x => String(x.id) === req.params.id);
    if (!s) { res.status(404).send('Not found'); return; }
    const dtStart = new Date(s.scheduled_at).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const dtEnd = new Date(new Date(s.scheduled_at).getTime() + (s.duration_minutes || 60) * 60000).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ExpertHub//Training//EN',
      'BEGIN:VEVENT',
      `UID:session-${s.id}@experthub.local`,
      `DTSTAMP:${dtStart}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${s.title}`,
      `DESCRIPTION:${s.description || ''}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    res.setHeader('Content-Type', 'text/calendar');
    res.setHeader('Content-Disposition', `attachment; filename="session-${s.id}.ics"`);
    res.send(ics);
  });

  router.get('/institution/materials', requireAuth, (_req, res) => {
    res.json({ materials: getDB().institutionMaterials });
  });

  router.post('/institution/materials', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const parsed = parseMultipartSimple(req);
    const title = parsed.fields.title || req.body?.title || parsed.fileName || 'Training Material';
    const mat = {
      id: genId(db),
      institution_id: 1,
      title,
      cohort_id: parsed.fields.cohort_id || req.body?.cohort_id || null,
      uploaded_by_name: req.user!.name,
      file_url: '#',
      file_size: parsed.fileText ? parsed.fileText.length : 124800,
      created_at: new Date().toISOString(),
    };
    db.institutionMaterials.unshift(mat);
    saveDB();
    res.status(201).json({ material: mat });
  });

  router.delete('/institution/materials/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.institutionMaterials = db.institutionMaterials.filter(m => String(m.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/assessments', requireAuth, (_req, res) => {
    res.json({ assessments: getDB().assessments });
  });

  router.post('/institution/assessments', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.cohorts.find(x => x.id === Number(req.body.cohort_id));
    const a = { id: genId(db), institution_id: 1, ...req.body, cohort_name: c?.name || '', status: 'active' };
    db.assessments.unshift(a);
    saveDB();
    res.status(201).json({ assessment: a });
  });

  router.delete('/institution/assessments/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.assessments = db.assessments.filter(a => String(a.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/assessments/:id/submissions', requireAuth, (req, res) => {
    res.json({ submissions: getDB().assessmentSubmissions.filter(s => String(s.assessment_id) === req.params.id) });
  });

  router.put('/institution/assessments/submissions/:id/grade', requireAuth, (req, res) => {
    const db = getDB();
    const sub = db.assessmentSubmissions.find(s => String(s.id) === req.params.id);
    if (sub) {
      sub.score = req.body.score;
      sub.feedback = req.body.feedback;
      sub.passed = req.body.passed ? 1 : 0;
      saveDB();
    }
    res.json({ submission: sub });
  });

  router.get('/institution/question-bank', requireAuth, (_req, res) => {
    res.json({ questions: getDB().questionBank });
  });

  router.post('/institution/question-bank', requireAuth, (req, res) => {
    const db = getDB();
    const q = {
      id: genId(db),
      institution_id: 1,
      ...req.body,
      options: Array.isArray(req.body.options) ? JSON.stringify(req.body.options) : req.body.options,
    };
    db.questionBank.unshift(q);
    saveDB();
    res.status(201).json({ question: q });
  });

  router.delete('/institution/question-bank/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.questionBank = db.questionBank.filter(q => String(q.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/projects', requireAuth, (_req, res) => {
    res.json({ projects: getDB().projects });
  });

  router.post('/institution/projects', requireAuth, (req, res) => {
    const db = getDB();
    const pj = { id: genId(db), institution_id: 1, ...req.body, submissions_count: 0, status: 'active' };
    db.projects.unshift(pj);
    saveDB();
    res.status(201).json({ project: pj });
  });

  router.get('/institution/projects/:id/submissions', requireAuth, (req, res) => {
    res.json({ submissions: getDB().projectSubmissions.filter(s => String(s.project_id) === req.params.id) });
  });

  router.put('/institution/projects/submissions/:id/grade', requireAuth, (req, res) => {
    const db = getDB();
    const sub = db.projectSubmissions.find(s => String(s.id) === req.params.id);
    if (sub) { sub.score = req.body.score; sub.feedback = req.body.feedback; saveDB(); }
    res.json({ submission: sub });
  });

  router.get('/institution/exam-proctor-sessions', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({ sessions: db.proctorSessions, flags: db.proctorFlags });
  });

  router.post('/institution/exam-proctor-sessions', requireAuth, (req, res) => {
    const db = getDB();
    const tr = db.users.find(u => u.id === Number(req.body.trainee_id));
    const ps = {
      id: genId(db),
      institution_id: 1,
      ...req.body,
      trainee_name: tr?.name || 'Trainee',
      integrity_score: null,
      status: 'scheduled',
    };
    db.proctorSessions.unshift(ps);
    saveDB();
    res.status(201).json({ session: ps });
  });

  router.put('/institution/exam-proctor-sessions/:id/invalidate', requireAuth, (req, res) => {
    const db = getDB();
    const ps = db.proctorSessions.find(s => String(s.id) === req.params.id);
    if (ps) { ps.status = 'invalidated'; saveDB(); }
    res.json({ ok: true });
  });

  router.get('/institution/certificates', requireAuth, (_req, res) => {
    res.json({ certificates: getDB().institutionCertificates });
  });

  router.get('/institution/blockchain-certs', requireAuth, (_req, res) => {
    res.json({ certificates: getDB().institutionCertificates.filter(c => c.blockchain_hash) });
  });

  router.post('/institution/certificates/issue', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const tr = db.users.find(u => u.id === Number(req.body.trainee_id));
    const pr = db.programmes.find(p => p.id === Number(req.body.programme_id));
    const serial = `EH-ACME-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const cert = {
      id: genId(db),
      institution_id: 1,
      serial,
      trainee_id: tr?.id,
      trainee_name: tr?.name || 'Trainee',
      programme_id: pr?.id,
      programme_title: pr?.title || '',
      title: pr?.title || 'Programme Certificate',
      awarding_body: req.body.awarding_body,
      grade: req.body.grade,
      cpd_points: Number(req.body.cpd_points || 0),
      issued_at: new Date().toISOString(),
      expires_at: req.body.valid_months ? new Date(Date.now() + Number(req.body.valid_months) * 30 * 86400000).toISOString() : null,
      revoked: false,
      blockchain_hash: `0x${crypto.randomBytes(32).toString('hex')}`,
    };
    db.institutionCertificates.unshift(cert);
    pushAudit('institution.certificate.issued', 'certificate', cert.id, req.user!.name);
    saveDB();
    res.status(201).json({ serial, certificate: cert });
  });

  router.put('/institution/certificates/:id/revoke', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.institutionCertificates.find(x => String(x.id) === req.params.id);
    if (c) { c.revoked = true; c.revoke_reason = req.body.reason; saveDB(); }
    res.json({ ok: true });
  });

  router.put('/institution/certificates/:id/renew', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.institutionCertificates.find(x => String(x.id) === req.params.id);
    if (c) {
      const months = Number(req.body.valid_months || 12);
      c.expires_at = new Date(Date.now() + months * 30 * 86400000).toISOString();
      c.revoked = false;
      saveDB();
    }
    res.json({ ok: true });
  });

  router.get('/institution/certificates/:id/pdf', (req, res) => {
    const db = getDB();
    const c = db.institutionCertificates.find(x => String(x.id) === req.params.id);
    if (!c) { res.status(404).send('Certificate not found'); return; }
    res.setHeader('Content-Type', 'text/html');
    res.send(`<!doctype html><html><head><title>${c.serial}</title></head><body style="font-family:sans-serif;padding:48px;text-align:center;border:8px double #1e3a8a;margin:32px">
      <h1>Certificate of Completion</h1><p>This certifies that</p><h2>${c.trainee_name}</h2>
      <p>has successfully completed</p><h3>${c.programme_title}</h3>
      <p>Serial: ${c.serial} · Issued: ${c.issued_at.slice(0, 10)}</p>
      <p style="font-size:12px;color:#64748b">Blockchain Hash: ${c.blockchain_hash || 'N/A'}</p>
      <script>window.print()</script></body></html>`);
  });

  router.get('/institution/skills', requireAuth, (_req, res) => {
    res.json({ skills: getDB().institutionSkills });
  });

  router.post('/institution/skills', requireAuth, (req, res) => {
    const db = getDB();
    const sk = { id: genId(db), institution_id: 1, target_level: 3, ...req.body };
    db.institutionSkills.push(sk);
    saveDB();
    res.status(201).json({ skill: sk });
  });

  router.delete('/institution/skills/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.institutionSkills = db.institutionSkills.filter(s => String(s.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/skills/matrix', requireAuth, (_req, res) => {
    const db = getDB();
    const trainees = db.users.filter(u => u.role === 'learner' && u.institution_id === 1);
    const matrix = trainees.map(t => {
      const levels: Record<number, number> = {};
      for (const s of db.institutionSkills) {
        const a = db.skillAssessments.find(x => x.trainee_id === t.id && x.skill_id === s.id);
        levels[s.id] = a ? a.level : 0;
      }
      return { trainee: { id: t.id, name: t.name, department: t.department }, levels };
    });
    res.json({ skills: db.institutionSkills, matrix });
  });

  router.put('/institution/skills/assess', requireAuth, (req, res) => {
    const db = getDB();
    const { trainee_id, skill_id, level } = req.body || {};
    const existing = db.skillAssessments.find(a => a.trainee_id === trainee_id && a.skill_id === skill_id);
    if (existing) existing.level = level;
    else db.skillAssessments.push({ trainee_id, skill_id, level });
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/skills-gap', requireAuth, (_req, res) => {
    const db = getDB();
    const trainees = db.users.filter(u => u.role === 'learner' && u.institution_id === 1);
    const depts = [...new Set(trainees.map(t => t.department || 'General'))];

    const departmentGaps = depts.map(dept => {
      const deptTrainees = trainees.filter(t => (t.department || 'General') === dept);
      const skills: Record<number, { avg: number; target: number }> = {};
      for (const sk of db.institutionSkills) {
        const vals = deptTrainees.map(t => db.skillAssessments.find(a => a.trainee_id === t.id && a.skill_id === sk.id)?.level || 0);
        const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
        skills[sk.id] = { avg: Math.round(avg * 10) / 10, target: sk.target_level || 3 };
      }
      return { department: dept, skills };
    });

    const topGaps = db.institutionSkills.map(sk => {
      const vals = trainees.map(t => db.skillAssessments.find(a => a.trainee_id === t.id && a.skill_id === sk.id)?.level || 0);
      const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
      const target = sk.target_level || 3;
      const gap = Math.max(0, Math.round((target - avg) * 10) / 10);
      return {
        skill_name: sk.name,
        category: sk.category,
        avg_level: avg,
        target_level: target,
        gap,
        affected_trainees: vals.filter(v => v < target).length,
        recommendation: gap >= 1.5 ? 'Assign intensive cohort workshop' : 'Self-paced refresher module',
      };
    });

    res.json({
      categories: db.institutionSkills,
      departmentGaps,
      topGaps,
      summary: {
        totalSkills: db.institutionSkills.length,
        skillsAtTarget: topGaps.filter(g => g.gap === 0).length,
        skillsBelowTarget: topGaps.filter(g => g.gap > 0).length,
        criticalGaps: topGaps.filter(g => g.gap >= 1.5).length,
      },
    });
  });

  router.post('/institution/skills-gap/recompute', requireAuth, (_req, res) => {
    res.json({ ok: true });
  });

  router.get('/institution/compliance-rules', requireAuth, (_req, res) => {
    res.json({ rules: getDB().complianceRules });
  });

  router.post('/institution/compliance-rules', requireAuth, (req, res) => {
    const db = getDB();
    const p = db.programmes.find(x => x.id === Number(req.body.programme_id));
    const r = { id: genId(db), institution_id: 1, ...req.body, programme_title: p?.title || '', active: true };
    db.complianceRules.unshift(r);
    saveDB();
    res.status(201).json({ rule: r });
  });

  router.get('/institution/compliance-runs', requireAuth, (_req, res) => {
    res.json({ runs: getDB().complianceRuns });
  });

  router.post('/institution/compliance/run', requireAuth, (_req, res) => {
    const db = getDB();
    const expired = db.institutionCertificates.filter(c => c.expires_at && new Date(c.expires_at) < new Date()).length;
    const run = {
      id: genId(db),
      institution_id: 1,
      run_name: `Automated Audit #${db.complianceRuns.length + 1}`,
      started_at: new Date().toISOString(),
      findings_count: expired,
      status: expired > 0 ? 'action_required' : 'passed',
    };
    db.complianceRuns.unshift(run);
    saveDB();
    res.json({ run });
  });

  router.get('/institution/approvals', requireAuth, (_req, res) => {
    res.json({ approvals: getDB().institutionApprovals });
  });

  router.put('/institution/approvals/:id', requireAuth, (req, res) => {
    const db = getDB();
    const a = db.institutionApprovals.find(x => String(x.id) === req.params.id);
    if (a) { Object.assign(a, req.body); saveDB(); }
    res.json({ ok: true });
  });

  router.get('/institution/learning-paths', requireAuth, (_req, res) => {
    const db = getDB();
    const paths = db.institutionLearningPaths.map(lp => {
      const steps = db.learningPathSteps.filter(s => s.path_id === lp.id).sort((a, b) => a.position - b.position);
      return { ...lp, step_count: steps.length, steps };
    });
    res.json({ paths });
  });

  router.post('/institution/learning-paths', requireAuth, (req, res) => {
    const db = getDB();
    const lp = { id: genId(db), institution_id: 1, ...req.body, enrolled_count: 0, completion_rate: 0 };
    db.institutionLearningPaths.unshift(lp);
    saveDB();
    res.status(201).json({ path: lp });
  });

  router.delete('/institution/learning-paths/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.institutionLearningPaths = db.institutionLearningPaths.filter(p => String(p.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.post('/institution/learning-paths/:id/steps', requireAuth, (req, res) => {
    const db = getDB();
    const pathId = Number(req.params.id);
    const prog = db.programmes.find(p => p.id === Number(req.body.programme_id));
    const pos = db.learningPathSteps.filter(s => s.path_id === pathId).length + 1;
    db.learningPathSteps.push({ id: genId(db), path_id: pathId, position: pos, programme_id: prog?.id, programme_title: prog?.title || '' });
    saveDB();
    res.status(201).json({ ok: true });
  });

  router.delete('/institution/learning-paths/steps/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.learningPathSteps = db.learningPathSteps.filter(s => String(s.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/org-units', requireAuth, (_req, res) => {
    res.json({ units: getDB().orgUnits });
  });

  router.post('/institution/org-units', requireAuth, (req, res) => {
    const db = getDB();
    const u = { id: genId(db), institution_id: 1, ...req.body };
    db.orgUnits.push(u);
    saveDB();
    res.status(201).json({ unit: u });
  });

  router.put('/institution/org-units/:id', requireAuth, (req, res) => {
    const db = getDB();
    const u = db.orgUnits.find(x => String(x.id) === req.params.id);
    if (u) { Object.assign(u, req.body); saveDB(); }
    res.json({ unit: u });
  });

  router.delete('/institution/org-units/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.orgUnits = db.orgUnits.filter(u => String(u.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/budgets', requireAuth, (_req, res) => {
    res.json({ budgets: getDB().budgets });
  });

  router.post('/institution/budgets', requireAuth, (req, res) => {
    const db = getDB();
    const b = { id: genId(db), institution_id: 1, spent: 0, ...req.body };
    db.budgets.push(b);
    saveDB();
    res.status(201).json({ budget: b });
  });

  router.put('/institution/budgets/:id', requireAuth, (req, res) => {
    const db = getDB();
    const b = db.budgets.find(x => String(x.id) === req.params.id);
    if (b) { Object.assign(b, req.body); saveDB(); }
    res.json({ budget: b });
  });

  router.get('/institution/budget-transactions', requireAuth, (_req, res) => {
    res.json({ transactions: getDB().budgetTransactions });
  });

  router.get('/institution/instructor-marketplace', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({
      instructors: db.users
        .filter(u => u.role === 'expert' && u.status === 'active')
        .map(u => ({ ...sanitizeUser(u), verified: u.verified_badge, programmes_completed: 6 })),
    });
  });

  router.get('/institution/instructor-contracts', requireAuth, (_req, res) => {
    res.json({ contracts: getDB().instructorContracts });
  });

  router.post('/institution/instructor-contracts', requireAuth, (req, res) => {
    const db = getDB();
    const inst = db.users.find(u => u.id === Number(req.body.instructor_id));
    const pr = db.programmes.find(p => p.id === Number(req.body.programme_id));
    const c = {
      id: genId(db),
      institution_id: 1,
      ...req.body,
      instructor_name: inst?.name || 'Instructor',
      programme_title: pr?.title || '',
      status: 'active',
    };
    db.instructorContracts.unshift(c);
    saveDB();
    res.status(201).json({ contract: c });
  });

  router.post('/institution/instructor-requests', requireAuth, (req, res) => {
    const db = getDB();
    db.instructorRequests.unshift({ id: genId(db), ...req.body, created_at: new Date().toISOString() });
    saveDB();
    res.status(201).json({ ok: true });
  });

  router.get('/institution/wellness', requireAuth, (_req, res) => {
    res.json({ scores: getDB().wellnessScores });
  });

  router.get('/institution/wellness-alerts', requireAuth, (_req, res) => {
    res.json({ alerts: getDB().wellnessAlerts.filter(a => a.status !== 'dismissed') });
  });

  router.post('/institution/wellness/recompute', requireAuth, (_req, res) => {
    res.json({ ok: true });
  });

  router.post('/institution/wellness-alerts/:id/intervene', requireAuth, (req, res) => {
    const db = getDB();
    const a = db.wellnessAlerts.find(x => String(x.id) === req.params.id);
    if (a) {
      a.status = 'intervened';
      pushNotification(a.trainee_id, 'Support check-in', 'Your training coordinator scheduled a check-in to support your progress.');
      saveDB();
    }
    res.json({ ok: true });
  });

  router.post('/institution/wellness-alerts/:id/dismiss', requireAuth, (req, res) => {
    const db = getDB();
    const a = db.wellnessAlerts.find(x => String(x.id) === req.params.id);
    if (a) { a.status = 'dismissed'; saveDB(); }
    res.json({ ok: true });
  });

  router.get('/institution/succession', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({
      trainees: db.users.filter(u => u.role === 'learner' && u.institution_id === 1).map(sanitizeUser),
      assignments: db.successionAssignments,
    });
  });

  router.post('/institution/succession/assign', requireAuth, (req, res) => {
    const db = getDB();
    const { trainee_id, box_code } = req.body || {};
    const boxMap: Record<string, { perf: string; pot: string }> = {
      star: { perf: 'high', pot: 'high' },
      high_pot: { perf: 'medium', pot: 'high' },
      enigma: { perf: 'low', pot: 'high' },
      current_star: { perf: 'high', pot: 'medium' },
      core: { perf: 'medium', pot: 'medium' },
      inconsistent: { perf: 'low', pot: 'medium' },
      trusted: { perf: 'high', pot: 'low' },
      dilemma: { perf: 'medium', pot: 'low' },
      risk: { perf: 'low', pot: 'low' },
    };
    const coords = boxMap[box_code] || { perf: 'medium', pot: 'medium' };
    const tr = db.users.find(u => u.id === Number(trainee_id));
    db.successionAssignments = db.successionAssignments.filter(a => a.trainee_id !== Number(trainee_id));
    db.successionAssignments.push({
      trainee_id: Number(trainee_id),
      trainee_name: tr?.name || 'Trainee',
      box_code,
      performance: coords.perf,
      potential: coords.pot,
    });
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/announcements', requireAuth, (_req, res) => {
    res.json({ announcements: getDB().announcements });
  });

  router.post('/institution/announcements', requireAuth, (req, res) => {
    const db = getDB();
    const a = { id: genId(db), institution_id: 1, ...req.body, view_count: 1, created_at: new Date().toISOString() };
    db.announcements.unshift(a);
    saveDB();
    res.status(201).json({ announcement: a });
  });

  router.put('/institution/announcements/:id', requireAuth, (req, res) => {
    const db = getDB();
    const a = db.announcements.find(x => String(x.id) === req.params.id);
    if (a) { Object.assign(a, req.body); saveDB(); }
    res.json({ announcement: a });
  });

  router.delete('/institution/announcements/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.announcements = db.announcements.filter(a => String(a.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/report-templates', requireAuth, (_req, res) => {
    res.json({ templates: getDB().reportTemplates });
  });

  router.post('/institution/report-templates', requireAuth, (req, res) => {
    const db = getDB();
    const t = { id: genId(db), ...req.body };
    db.reportTemplates.push(t);
    saveDB();
    res.status(201).json(t);
  });

  router.get('/institution/scheduled-reports', requireAuth, (_req, res) => {
    res.json({ reports: getDB().scheduledReports });
  });

  router.post('/institution/scheduled-reports', requireAuth, (req, res) => {
    const db = getDB();
    const r = { id: genId(db), institution_id: 1, template_name: 'Scheduled Custom Report', frequency: req.body.frequency, next_run_at: new Date(Date.now() + 7 * 86400000).toISOString(), active: true };
    db.scheduledReports.unshift(r);
    saveDB();
    res.status(201).json({ report: r });
  });

  router.get('/institution/report-definitions', requireAuth, (_req, res) => {
    res.json({ definitions: getDB().reportDefinitions });
  });

  router.post('/institution/report-definitions', requireAuth, (req, res) => {
    const db = getDB();
    const d = { id: genId(db), institution_id: 1, ...req.body, created_at: new Date().toISOString() };
    db.reportDefinitions.unshift(d);
    saveDB();
    res.status(201).json({ definition: d });
  });

  router.put('/institution/report-definitions/:id', requireAuth, (req, res) => {
    const db = getDB();
    const d = db.reportDefinitions.find(x => String(x.id) === req.params.id);
    if (d) { Object.assign(d, req.body); saveDB(); }
    res.json({ definition: d });
  });

  router.delete('/institution/report-definitions/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.reportDefinitions = db.reportDefinitions.filter(d => String(d.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/report-definitions/:id/run', requireAuth, (req, res) => {
    const db = getDB();
    const def = db.reportDefinitions.find(d => String(d.id) === req.params.id);
    if (!def) { res.status(404).json({ error: 'Report definition not found' }); return; }
    const sourceMap: Record<string, any[]> = {
      trainee: db.users.filter(u => u.role === 'learner').map(sanitizeUser),
      programme: db.programmes,
      cohort: db.cohorts,
      assessment: db.assessments,
      certificate: db.institutionCertificates,
      budget: db.budgets,
      instructor: db.users.filter(u => u.role === 'expert').map(sanitizeUser),
    };
    const rawRows = sourceMap[def.data_source] || [];
    const cols: string[] = def.columns || [];
    const rows = rawRows.map(r => {
      if (!cols.length) return r;
      const out: Record<string, any> = {};
      for (const c of cols) out[c] = r[c] ?? '';
      return out;
    });
    res.json({ rows });
  });

  router.get('/institution/reports/programme-scorecard', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({
      scorecard: db.programmes.map(p => ({
        title: p.title,
        status: p.status,
        total_enrolled: p.enrolled_count,
        total_completed: Math.round((p.enrolled_count || 0) * 0.65),
        avg_progress: 74,
        cost_per_seat: p.cost_per_seat,
      })),
    });
  });

  router.get('/institution/reports/cohort-comparison', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({
      cohorts: db.cohorts.map(c => ({
        name: c.name,
        programme_title: c.programme_title,
        enrolled: c.trainee_count,
        avg_progress: 78,
        avg_score: 86,
        presents: 20,
        attendance_total: 22,
      })),
    });
  });

  router.get('/institution/reports/trainee-progress-heatmap', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({
      heatmap: db.institutionEnrollments.map(e => ({
        name: e.trainee_name,
        department: e.department,
        programme_title: e.programme_title,
        progress: e.progress,
        pace: e.progress >= 85 ? 'ahead' : e.progress >= 60 ? 'on_track' : e.progress >= 40 ? 'behind' : 'at_risk',
      })),
    });
  });

  router.get('/institution/reports/compliance', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({
      compliance: db.institutionCertificates.map(c => ({
        name: c.trainee_name,
        department: 'Engineering',
        title: c.title,
        expires_at: c.expires_at,
        compliance_status: c.revoked ? 'revoked' : c.expires_at && new Date(c.expires_at) < new Date() ? 'expired' : 'valid',
      })),
    });
  });

  router.get('/institution/reports/cost', requireAuth, (_req, res) => {
    const db = getDB();
    const cost = db.programmes.map(p => {
      const total = (p.enrolled_count || 0) * (p.cost_per_seat || 0) + (p.trainer_cost || 0) + (p.materials_cost || 0);
      return {
        title: p.title,
        seats: p.enrolled_count || 0,
        cost_per_seat: p.cost_per_seat || 0,
        trainer_cost: p.trainer_cost || 0,
        materials_cost: p.materials_cost || 0,
        total_cost: total,
      };
    });
    res.json({ cost, total_cost: cost.reduce((s, r) => s + r.total_cost, 0) });
  });

  router.get('/institution/api-keys', requireAuth, (_req, res) => {
    res.json({ keys: getDB().apiKeys });
  });

  router.post('/institution/api-keys', requireAuth, (req, res) => {
    const db = getDB();
    const fullKey = `eh_live_${crypto.randomBytes(18).toString('hex')}`;
    const k = {
      id: genId(db),
      institution_id: 1,
      name: req.body.name || 'API Key',
      prefix: fullKey.slice(0, 14),
      scopes: req.body.scopes || [],
      last_used_at: null,
      revoked: false,
    };
    db.apiKeys.unshift(k);
    saveDB();
    res.status(201).json({ key: fullKey, record: k });
  });

  router.put('/institution/api-keys/:id/revoke', requireAuth, (req, res) => {
    const db = getDB();
    const k = db.apiKeys.find(x => String(x.id) === req.params.id);
    if (k) { k.revoked = true; saveDB(); }
    res.json({ ok: true });
  });

  router.get('/institution/webhooks', requireAuth, (_req, res) => {
    res.json({ webhooks: getDB().webhooks });
  });

  router.post('/institution/webhooks', requireAuth, (req, res) => {
    const db = getDB();
    const w = { id: genId(db), institution_id: 1, ...req.body, active: true, last_fired_at: null };
    db.webhooks.unshift(w);
    saveDB();
    res.status(201).json({ webhook: w });
  });

  router.put('/institution/webhooks/:id', requireAuth, (req, res) => {
    const db = getDB();
    const w = db.webhooks.find(x => String(x.id) === req.params.id);
    if (w) { Object.assign(w, req.body); saveDB(); }
    res.json({ webhook: w });
  });

  router.post('/institution/webhooks/:id/test', requireAuth, (req, res) => {
    const db = getDB();
    const w = db.webhooks.find(x => String(x.id) === req.params.id);
    if (w) { w.last_fired_at = new Date().toISOString(); saveDB(); }
    res.json({ ok: true, status: 200 });
  });

  router.delete('/institution/webhooks/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.webhooks = db.webhooks.filter(w => String(w.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  router.get('/institution/sso', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    res.json({ config: db.ssoConfigs[req.user!.institution_id || 1] || {} });
  });

  router.put('/institution/sso', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const id = req.user!.institution_id || 1;
    db.ssoConfigs[id] = { ...(db.ssoConfigs[id] || {}), ...req.body };
    saveDB();
    res.json({ config: db.ssoConfigs[id] });
  });

  router.put('/institution/security-policy', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const id = req.user!.institution_id || 1;
    db.ssoConfigs[id] = { ...(db.ssoConfigs[id] || {}), ...req.body };
    saveDB();
    res.json({ config: db.ssoConfigs[id] });
  });

  router.put('/institution/settings', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const id = req.user!.institution_id || 1;
    db.institutionSettings[id] = { ...(db.institutionSettings[id] || {}), ...req.body };
    const inst = db.institutions.find(i => i.id === id);
    if (inst && req.body.name) inst.name = req.body.name;
    if (inst && req.body.contact_email) inst.contact_email = req.body.contact_email;
    saveDB();
    res.json({ settings: db.institutionSettings[id] });
  });

  router.get('/institution/team', requireAuth, (_req, res) => {
    const db = getDB();
    res.json({ team: db.users.filter(u => u.role === 'institution').map(sanitizeUser) });
  });

  router.post('/institution/team/invite', requireAuth, (req, res) => {
    const db = getDB();
    const temp = crypto.randomBytes(5).toString('hex');
    const u: UserRecord = {
      id: genId(db),
      name: req.body.name,
      email: req.body.email,
      password_hash: hashPassword(temp),
      role: 'institution',
      status: 'active',
      institution_id: 1,
      institution_name: 'Acme Corp Academy',
      institution_role: req.body.institution_role || 'coordinator',
      created_at: new Date().toISOString(),
    };
    db.users.push(u);
    saveDB();
    res.status(201).json({ member: sanitizeUser(u), temp_password: temp });
  });

  router.put('/institution/team/:id/role', requireAuth, (req, res) => {
    const db = getDB();
    const u = db.users.find(x => String(x.id) === req.params.id);
    if (u) { u.institution_role = req.body.institution_role; saveDB(); }
    res.json({ ok: true });
  });

  router.put('/institution/team/:id/permissions', requireAuth, (req, res) => {
    const db = getDB();
    const u = db.users.find(x => String(x.id) === req.params.id);
    if (u) {
      const map: Record<string, boolean> = {};
      for (const p of req.body.permissions || []) map[p.key] = Boolean(p.granted);
      u.permissions = map;
      saveDB();
    }
    res.json({ ok: true });
  });

  router.delete('/institution/team/:id', requireAuth, (req, res) => {
    const db = getDB();
    db.users = db.users.filter(u => String(u.id) !== req.params.id);
    saveDB();
    res.json({ ok: true });
  });

  /* ==================== MULTI-SECTOR INSTITUTION DIRECTORY, PERFORMANCE, QC & PRODUCTION ==================== */
  router.get('/institution/directory', requireAuth, (req, res) => {
    const db = getDB();
    const sector = String(req.query.sector || '').trim();
    const field = String(req.query.training_field || '').trim();
    let list = db.institutions;
    if (sector) list = list.filter((i) => i.sector === sector);
    if (field) list = list.filter((i) => i.training_field === field);
    res.json({ institutions: list });
  });

  router.post('/institution/directory', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const inst = {
      id: genId(db),
      name: String(req.body.name || 'New Training Institution').trim(),
      type: String(req.body.type || 'corporate'),
      sector: String(req.body.sector || 'Corporate & Enterprise'),
      training_field: String(req.body.training_field || 'Leadership & Career Readiness'),
      industry: String(req.body.industry || req.body.sector || 'Workforce Development'),
      contact_email: String(req.body.contact_email || req.user!.email),
      contact_phone: String(req.body.contact_phone || ''),
      address: String(req.body.address || 'Global Campus'),
      ops_manager_id: req.user!.id,
      ops_manager_name: String(req.body.ops_manager_name || req.user!.name),
      ops_manager_email: req.user!.email,
      programme_count: 0,
      accreditation: String(req.body.accreditation || 'ISO 21001 Certified'),
      status: 'active',
      created_at: new Date().toISOString(),
    };
    db.institutions.unshift(inst);
    saveDB();
    res.status(201).json({ institution: inst });
  });

  router.get('/institution/training-activities', requireAuth, (req, res) => {
    const db = getDB();
    const instId = Number(req.query.institution_id || 0);
    const sector = String(req.query.sector || '').trim();
    const field = String(req.query.training_field || '').trim();
    const type = String(req.query.activity_type || '').trim();
    let list = db.trainingActivities || [];
    if (instId) list = list.filter((a) => Number(a.institution_id) === instId);
    if (sector) list = list.filter((a) => a.sector === sector);
    if (field) list = list.filter((a) => a.training_field === field);
    if (type) list = list.filter((a) => a.activity_type === type);
    res.json({ activities: list });
  });

  router.post('/institution/training-activities', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const instId = Number(req.body.institution_id || 1);
    const inst = db.institutions.find((i) => i.id === instId);
    const activity = {
      id: genId(db),
      institution_id: instId,
      institution_name: inst?.name || 'Acme Corp Academy',
      sector: String(req.body.sector || inst?.sector || 'Corporate & Enterprise'),
      training_field: String(req.body.training_field || inst?.training_field || 'Leadership & Career Readiness'),
      activity_type: String(req.body.activity_type || 'Live Workshop & Cohort'),
      title: String(req.body.title || '').trim(),
      facilitator: String(req.body.facilitator || req.user!.name),
      location: String(req.body.location || 'Main Training Facility'),
      participants_count: Number(req.body.participants_count || 20),
      completion_pct: Number(req.body.completion_pct || 0),
      quality_score: Number(req.body.quality_score || 94),
      scheduled_at: req.body.scheduled_at || new Date(Date.now() + 86400000 * 2).toISOString(),
      status: String(req.body.status || 'scheduled'),
    };
    db.trainingActivities.unshift(activity);
    saveDB();
    res.status(201).json({ activity });
  });

  router.put('/institution/training-activities/:id/status', requireAuth, (req, res) => {
    const db = getDB();
    const act = db.trainingActivities.find((a) => String(a.id) === req.params.id);
    if (!act) { res.status(404).json({ error: 'Activity not found' }); return; }
    if (req.body.status) act.status = String(req.body.status);
    if (req.body.completion_pct !== undefined) act.completion_pct = Number(req.body.completion_pct);
    if (req.body.quality_score !== undefined) act.quality_score = Number(req.body.quality_score);
    saveDB();
    res.json({ activity: act });
  });

  router.get('/institution/performance', requireAuth, (req, res) => {
    const db = getDB();
    const instId = Number(req.query.institution_id || 0);
    const reviews = instId
      ? (db.performanceReviews || []).filter((r) => Number(r.institution_id) === instId)
      : (db.performanceReviews || []);
    const avgLift = reviews.length
      ? Math.round(reviews.reduce((s, r) => s + Number(r.productivity_lift_pct || 0), 0) / reviews.length)
      : 0;
    const avgRoi = reviews.length
      ? Math.round(reviews.reduce((s, r) => s + Number(r.roi_pct || 0), 0) / reviews.length)
      : 0;
    const avgDays = reviews.length
      ? Math.round(reviews.reduce((s, r) => s + Number(r.time_to_competency_days || 0), 0) / reviews.length)
      : 0;
    const avgPost = reviews.length
      ? Math.round(reviews.reduce((s, r) => s + Number(r.post_training_score || 0), 0) / reviews.length)
      : 0;
    res.json({
      summary: {
        avgProductivityLiftPct: avgLift,
        avgTrainingRoiPct: avgRoi,
        avgTimeToCompetencyDays: avgDays,
        avgPostTrainingScore: avgPost,
        exceedingTargetCount: reviews.filter((r) => r.status === 'exceeds_target').length,
      },
      reviews,
    });
  });

  router.post('/institution/performance/reviews', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const instId = Number(req.body.institution_id || 1);
    const inst = db.institutions.find((i) => i.id === instId);
    const pre = Number(req.body.pre_training_score || 65);
    const post = Number(req.body.post_training_score || 88);
    const lift = req.body.productivity_lift_pct !== undefined ? Number(req.body.productivity_lift_pct) : Math.max(0, post - pre);
    const review = {
      id: genId(db),
      institution_id: instId,
      institution_name: inst?.name || 'Acme Corp Academy',
      trainee_id: Number(req.body.trainee_id || 0),
      trainee_name: String(req.body.trainee_name || '').trim(),
      department: String(req.body.department || 'Operations'),
      training_field: String(req.body.training_field || inst?.training_field || 'Leadership & Career Readiness'),
      reviewer_name: req.user!.name,
      pre_training_score: pre,
      post_training_score: post,
      productivity_lift_pct: lift,
      time_to_competency_days: Number(req.body.time_to_competency_days || 21),
      roi_pct: Number(req.body.roi_pct || Math.round(lift * 8.5)),
      status: String(req.body.status || (post >= 85 ? 'exceeds_target' : post >= 75 ? 'meets_target' : 'coaching_plan')),
      notes: String(req.body.notes || ''),
      reviewed_at: new Date().toISOString(),
    };
    db.performanceReviews.unshift(review);
    saveDB();
    res.status(201).json({ review });
  });

  router.get('/institution/quality-audits', requireAuth, (req, res) => {
    const db = getDB();
    const instId = Number(req.query.institution_id || 0);
    const audits = instId
      ? (db.qualityAudits || []).filter((a) => Number(a.institution_id) === instId)
      : (db.qualityAudits || []);
    const avgScore = audits.length
      ? Math.round(audits.reduce((s, a) => s + Number(a.score || 0), 0) / audits.length)
      : 100;
    const openCapas = audits.filter((a) => a.capa_status === 'open' || a.capa_status === 'in_progress').length;
    res.json({
      summary: {
        avgQualityScore: avgScore,
        openCapas,
        totalDefects: audits.reduce((s, a) => s + Number(a.defects_found || 0), 0),
        verifiedCount: audits.filter((a) => a.capa_status === 'verified' || a.capa_status === 'closed').length,
      },
      audits,
    });
  });

  router.post('/institution/quality-audits', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const instId = Number(req.body.institution_id || 1);
    const inst = db.institutions.find((i) => i.id === instId);
    const audit = {
      id: genId(db),
      institution_id: instId,
      institution_name: inst?.name || 'Acme Corp Academy',
      standard: String(req.body.standard || 'ISO 21001 Training QA'),
      scope: String(req.body.scope || '').trim(),
      inspector: String(req.body.inspector || req.user!.name),
      score: Number(req.body.score || 92),
      defects_found: Number(req.body.defects_found || 0),
      severity: String(req.body.severity || 'minor'),
      capa_status: String(req.body.capa_status || (Number(req.body.defects_found || 0) > 0 ? 'open' : 'verified')),
      root_cause: String(req.body.root_cause || ''),
      audited_at: new Date().toISOString(),
    };
    db.qualityAudits.unshift(audit);
    saveDB();
    res.status(201).json({ audit });
  });

  router.put('/institution/quality-audits/:id', requireAuth, (req, res) => {
    const db = getDB();
    const audit = db.qualityAudits.find((a) => String(a.id) === req.params.id);
    if (!audit) { res.status(404).json({ error: 'Audit not found' }); return; }
    if (req.body.capa_status) audit.capa_status = String(req.body.capa_status);
    if (req.body.score !== undefined) audit.score = Number(req.body.score);
    if (req.body.root_cause !== undefined) audit.root_cause = String(req.body.root_cause);
    saveDB();
    res.json({ audit });
  });

  router.get('/institution/production/overview', requireAuth, (req, res) => {
    const db = getDB();
    const instId = Number(req.query.institution_id || 0);
    const sops = instId ? (db.productionSops || []).filter((s) => Number(s.institution_id) === instId) : (db.productionSops || []);
    const permits = instId ? (db.operatorCertifications || []).filter((p) => Number(p.institution_id) === instId) : (db.operatorCertifications || []);
    const gates = instId ? (db.productionGates || []).filter((g) => Number(g.institution_id) === instId) : (db.productionGates || []);
    res.json({ sops, permits, gates });
  });

  router.post('/institution/production/sops', requireAuth, (req, res) => {
    const db = getDB();
    const instId = Number(req.body.institution_id || 1);
    const inst = db.institutions.find((i) => i.id === instId);
    const sop = {
      id: genId(db),
      institution_id: instId,
      institution_name: inst?.name || 'Acme Corp Academy',
      code: String(req.body.code || `SOP-${Math.floor(100 + Math.random() * 900)}`),
      title: String(req.body.title || '').trim(),
      version: String(req.body.version || 'v1.0'),
      field: String(req.body.field || inst?.training_field || 'Operations'),
      acknowledged_count: 1,
      required_count: Number(req.body.required_count || 20),
      status: 'published',
      updated_at: new Date().toISOString(),
    };
    db.productionSops.unshift(sop);
    saveDB();
    res.status(201).json({ sop });
  });

  router.put('/institution/production/sops/:id/acknowledge', requireAuth, (req, res) => {
    const db = getDB();
    const sop = db.productionSops.find((s) => String(s.id) === req.params.id);
    if (!sop) { res.status(404).json({ error: 'SOP not found' }); return; }
    sop.acknowledged_count = Math.min(Number(sop.required_count || 20), Number(sop.acknowledged_count || 0) + 1);
    if (sop.acknowledged_count >= sop.required_count) sop.status = 'published';
    sop.updated_at = new Date().toISOString();
    saveDB();
    res.json({ sop });
  });

  router.post('/institution/production/permits', requireAuth, (req, res) => {
    const db = getDB();
    const instId = Number(req.body.institution_id || 1);
    const permit = {
      id: genId(db),
      institution_id: instId,
      trainee_name: String(req.body.trainee_name || '').trim(),
      asset_name: String(req.body.asset_name || '').trim(),
      permit_code: String(req.body.permit_code || `OPS-${Math.floor(100 + Math.random() * 900)}`),
      safety_level: String(req.body.safety_level || 'Tier 2 Certified'),
      expires_at: req.body.expires_at || new Date(Date.now() + 86400000 * 180).toISOString(),
      status: String(req.body.status || 'authorized'),
    };
    db.operatorCertifications.unshift(permit);
    saveDB();
    res.status(201).json({ permit });
  });

  router.put('/institution/production/permits/:id', requireAuth, (req, res) => {
    const db = getDB();
    const permit = db.operatorCertifications.find((p) => String(p.id) === req.params.id);
    if (!permit) { res.status(404).json({ error: 'Permit not found' }); return; }
    if (req.body.status) permit.status = String(req.body.status);
    saveDB();
    res.json({ permit });
  });

  router.post('/institution/production/gates', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const instId = Number(req.body.institution_id || 1);
    const inst = db.institutions.find((i) => i.id === instId);
    const crewPct = Number(req.body.crew_trained_pct ?? 95);
    const qcScore = Number(req.body.qc_score ?? 94);
    const incidents = Number(req.body.open_incidents ?? 0);
    const autoCleared = crewPct >= 95 && qcScore >= 90 && incidents === 0;
    const gate = {
      id: genId(db),
      institution_id: instId,
      institution_name: inst?.name || 'Acme Corp Academy',
      line_or_service: String(req.body.line_or_service || '').trim(),
      shift_or_window: String(req.body.shift_or_window || 'Standard Shift'),
      crew_trained_pct: crewPct,
      qc_score: qcScore,
      open_incidents: incidents,
      gate_status: String(req.body.gate_status || (autoCleared ? 'cleared' : 'hold_capa')),
      signed_off_by: autoCleared ? req.user!.name : 'Pending QA Sign-off',
      updated_at: new Date().toISOString(),
    };
    db.productionGates.unshift(gate);
    saveDB();
    res.status(201).json({ gate });
  });

  router.put('/institution/production/gates/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const gate = db.productionGates.find((g) => String(g.id) === req.params.id);
    if (!gate) { res.status(404).json({ error: 'Production gate not found' }); return; }
    if (req.body.gate_status) {
      gate.gate_status = String(req.body.gate_status);
      if (gate.gate_status === 'cleared') {
        gate.signed_off_by = req.user!.name;
        gate.open_incidents = 0;
      }
    }
    if (req.body.open_incidents !== undefined) gate.open_incidents = Number(req.body.open_incidents);
    gate.updated_at = new Date().toISOString();
    saveDB();
    res.json({ gate });
  });

  /* ==================== COMPREHENSIVE LEARNING & LEARNER SUPPORT ==================== */
  router.get('/eschool/courses/:id/flashcards', requireAuth, (req, res) => {
    const db = getDB();
    res.json({ flashcards: db.courseFlashcards.filter(f => String(f.course_id) === req.params.id) });
  });

  router.post('/eschool/courses/:id/flashcards', requireAuth, (req, res) => {
    const db = getDB();
    const card = {
      id: genId(db),
      course_id: Number(req.params.id),
      front: String(req.body.front || ''),
      back: String(req.body.back || ''),
      mastery: 'new',
      review_count: 0,
    };
    db.courseFlashcards.unshift(card);
    saveDB();
    res.status(201).json({ flashcard: card });
  });

  router.post('/eschool/flashcards/:id/review', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const card = db.courseFlashcards.find(f => String(f.id) === req.params.id);
    if (!card) { res.status(404).json({ error: 'Flashcard not found' }); return; }
    card.mastery = req.body.mastery || 'mastered';
    card.review_count = (card.review_count || 0) + 1;
    const xp = db.userXP[req.user!.id] || { xp: 0, current_streak: 1, longest_streak: 1, last_active: new Date().toISOString() };
    xp.xp += 5;
    db.userXP[req.user!.id] = xp;
    saveDB();
    res.json({ flashcard: card });
  });

  router.post('/eschool/courses/:id/diagnostic', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const score = Number(req.body.score || 0);
    const recommendation = score >= 80
      ? 'Accelerated Path: Skip introductory readings and focus directly on labs & capstone assignments.'
      : score >= 50
      ? 'Balanced Path: Complete core modules paired with spaced-repetition flashcards.'
      : 'Guided Foundation Path: Review primer notes, join a study circle, and schedule a 15m TA office hour.';
    const rec = {
      id: genId(db),
      user_id: req.user!.id,
      course_id: Number(req.params.id),
      score,
      recommendation,
      created_at: new Date().toISOString(),
    };
    db.courseDiagnostics.unshift(rec);
    saveDB();
    res.status(201).json({ diagnostic: rec });
  });

  router.get('/eschool/lessons/:id/bookmarks', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    res.json({ bookmarks: db.lessonBookmarks.filter(b => String(b.lesson_id) === req.params.id && b.user_id === req.user!.id) });
  });

  router.post('/eschool/lessons/:id/bookmarks', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const bm = {
      id: genId(db),
      user_id: req.user!.id,
      lesson_id: Number(req.params.id),
      label: String(req.body.label || 'Key moment'),
      timestamp_sec: Number(req.body.timestamp_sec || 0),
      created_at: new Date().toISOString(),
    };
    db.lessonBookmarks.unshift(bm);
    saveDB();
    res.status(201).json({ bookmark: bm });
  });

  router.get('/eschool/lessons/:id/assignments', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    res.json({
      submissions: db.assignmentSubmissions.filter(s => String(s.lesson_id) === req.params.id && (s.user_id === req.user!.id || req.user!.role !== 'learner')),
    });
  });

  router.post('/eschool/lessons/:id/submit-assignment', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const lid = Number(req.params.id);
    const lesson = db.courseLessons.find(l => l.id === lid);
    const sub = {
      id: genId(db),
      lesson_id: lid,
      course_id: lesson?.course_id || Number(req.body.course_id || 1),
      user_id: req.user!.id,
      user_name: req.user!.name,
      submission_text: String(req.body.submission_text || ''),
      score: null,
      feedback: 'Submitted — awaiting instructor rubric review',
      status: 'submitted',
      submitted_at: new Date().toISOString(),
    };
    db.assignmentSubmissions.unshift(sub);
    saveDB();
    res.status(201).json({ submission: sub });
  });

  router.get('/user/study-plan', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const plan = db.studyPlans[req.user!.id] || {
      weekly_hours_goal: 5,
      preferred_days: ['Tue', 'Thu', 'Sun'],
      daily_minutes: 30,
      learning_style: 'Mixed video + quizzes',
      reminder_time: '18:30',
      streak_freeze_available: 1,
      focus_minutes_logged: 0,
    };
    res.json({ plan });
  });

  router.put('/user/study-plan', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    db.studyPlans[req.user!.id] = { ...(db.studyPlans[req.user!.id] || {}), ...(req.body || {}) };
    saveDB();
    res.json({ plan: db.studyPlans[req.user!.id] });
  });

  router.post('/user/study-plan/log-focus', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const mins = Number(req.body.minutes || 25);
    const plan = db.studyPlans[req.user!.id] || { weekly_hours_goal: 5, preferred_days: [], daily_minutes: 30, streak_freeze_available: 1, focus_minutes_logged: 0 };
    plan.focus_minutes_logged = (plan.focus_minutes_logged || 0) + mins;
    db.studyPlans[req.user!.id] = plan;
    const xp = db.userXP[req.user!.id] || { xp: 0, current_streak: 1, longest_streak: 1, last_active: new Date().toISOString() };
    xp.xp += Math.max(10, Math.round(mins / 2));
    db.userXP[req.user!.id] = xp;
    saveDB();
    res.json({ plan, xp });
  });

  router.get('/user/accommodations', requireAuth, (req: AuthedRequest, res) => {
    res.json({
      accommodations: req.user!.accommodations || {
        dyslexia_font: false,
        extended_time_pct: 0,
        captions_required: true,
        high_contrast: false,
        study_reminders: true,
      },
    });
  });

  router.put('/user/accommodations', requireAuth, (req: AuthedRequest, res) => {
    req.user!.accommodations = { ...(req.user!.accommodations || {}), ...(req.body || {}) };
    saveDB();
    res.json({ accommodations: req.user!.accommodations });
  });

  router.get('/learning-support/study-groups', requireAuth, (_req, res) => {
    res.json({ groups: getDB().studyGroups });
  });

  router.post('/learning-support/study-groups', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const course = db.courses.find(c => c.id === Number(req.body.course_id));
    const g = {
      id: genId(db),
      name: String(req.body.name || 'Peer Study Circle'),
      course_id: Number(req.body.course_id || 1),
      course_title: course?.title || 'General Learning',
      member_count: 1,
      next_meetup: req.body.next_meetup || new Date(Date.now() + 3 * 86400000).toISOString(),
      host_name: req.user!.name,
      joined: true,
    };
    db.studyGroups.unshift(g);
    saveDB();
    res.status(201).json({ group: g });
  });

  router.post('/learning-support/study-groups/:id/toggle', requireAuth, (req, res) => {
    const db = getDB();
    const g = db.studyGroups.find(x => String(x.id) === req.params.id);
    if (g) {
      g.joined = !g.joined;
      g.member_count = Math.max(1, (g.member_count || 1) + (g.joined ? 1 : -1));
      saveDB();
    }
    res.json({ group: g });
  });

  router.get('/learning-support/requests', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const list = req.user!.role === 'learner'
      ? db.learningSupportRequests.filter(r => r.user_id === req.user!.id)
      : db.learningSupportRequests;
    res.json({ requests: list });
  });

  router.post('/learning-support/requests', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const item = {
      id: genId(db),
      user_id: req.user!.id,
      user_name: req.user!.name,
      category: req.body.category || 'Concept Tutoring',
      course_title: req.body.course_title || 'General Study Support',
      topic: req.body.topic,
      preferred_format: req.body.preferred_format || '15m TA Office Hours',
      status: 'open',
      assigned_mentor: 'Learning Support Desk',
      response_note: null,
      created_at: new Date().toISOString(),
    };
    db.learningSupportRequests.unshift(item);
    saveDB();
    res.status(201).json({ request: item });
  });

  router.put('/learning-support/requests/:id', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const item = db.learningSupportRequests.find(r => String(r.id) === req.params.id);
    if (!item) { res.status(404).json({ error: 'Support request not found' }); return; }
    if (req.body.status) item.status = req.body.status;
    if (req.body.response_note !== undefined) item.response_note = req.body.response_note;
    item.assigned_mentor = req.body.assigned_mentor || req.user!.name;
    saveDB();
    res.json({ request: item });
  });

  /* ==================== ADVANCED CONSULTATION WORKSPACE & DECISION ENGINE ==================== */
  router.get('/consultations/:id/workspace', requireAuth, (req, res) => {
    const db = getDB();
    const cid = Number(req.params.id);
    const consultation = db.consultations.find(c => c.id === cid);
    if (!consultation) { res.status(404).json({ error: 'Consultation not found' }); return; }
    res.json({
      consultation,
      messages: db.consultationMessages.filter(m => m.consultation_id === cid),
      action_items: db.consultationActionItems.filter(a => a.consultation_id === cid),
      matrix: db.consultationMatrices[cid] || null,
    });
  });

  router.put('/consultations/:id/intake', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.consultations.find(x => String(x.id) === req.params.id);
    if (!c) { res.status(404).json({ error: 'Not found' }); return; }
    c.intake_brief = { ...(c.intake_brief || {}), ...(req.body || {}) };
    saveDB();
    res.json({ consultation: c });
  });

  router.put('/consultations/:id/notes', requireAuth, (req, res) => {
    const db = getDB();
    const c = db.consultations.find(x => String(x.id) === req.params.id);
    if (!c) { res.status(404).json({ error: 'Not found' }); return; }
    c.shared_notes = String(req.body.shared_notes || '');
    if (req.body.ai_summary !== undefined) c.ai_summary = String(req.body.ai_summary || '');
    saveDB();
    res.json({ consultation: c });
  });

  router.put('/consultations/:id/decision-matrix', requireAuth, (req, res) => {
    const db = getDB();
    const cid = Number(req.params.id);
    db.consultationMatrices[cid] = req.body;
    saveDB();
    res.json({ matrix: db.consultationMatrices[cid] });
  });

  router.post('/consultations/:id/action-items', requireAuth, (req, res) => {
    const db = getDB();
    const item = {
      id: genId(db),
      consultation_id: Number(req.params.id),
      title: String(req.body.title || ''),
      owner: String(req.body.owner || 'Client'),
      due_date: req.body.due_date || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      completed: false,
    };
    db.consultationActionItems.push(item);
    saveDB();
    res.status(201).json({ item });
  });

  router.put('/consultations/:id/action-items/:itemId', requireAuth, (req, res) => {
    const db = getDB();
    const item = db.consultationActionItems.find(a => String(a.id) === req.params.itemId && String(a.consultation_id) === req.params.id);
    if (item) { Object.assign(item, req.body); saveDB(); }
    res.json({ item });
  });

  router.delete('/consultations/:id/action-items/:itemId', requireAuth, (req, res) => {
    const db = getDB();
    db.consultationActionItems = db.consultationActionItems.filter(a => String(a.id) !== req.params.itemId);
    saveDB();
    res.json({ ok: true });
  });

  router.post('/consultations/:id/followup', requireAuth, (req: AuthedRequest, res) => {
    const db = getDB();
    const prev = db.consultations.find(x => String(x.id) === req.params.id);
    if (!prev) { res.status(404).json({ error: 'Not found' }); return; }
    const follow = {
      id: genId(db),
      user_id: prev.user_id,
      client_name: prev.client_name,
      client_email: prev.client_email,
      expert_id: prev.expert_id,
      expert_name: prev.expert_name,
      expert_specialization: prev.expert_specialization,
      domain_category: prev.domain_category,
      title: `Follow-Up: ${prev.title}`,
      description: req.body.focus || 'Progress checkpoint & outcome calibration.',
      consultation_type: 'video',
      session_type: 'follow_up',
      duration_minutes: 30,
      price: Math.round(Number(prev.price || 80) * 0.8),
      payment_status: 'held',
      status: 'confirmed',
      scheduled_at: req.body.scheduled_at || new Date(Date.now() + 7 * 86400000).toISOString(),
      created_at: new Date().toISOString(),
    };
    db.consultations.unshift(follow);
    saveDB();
    res.status(201).json({ consultation: follow });
  });

  return router;
}
