import express from 'express';
import { createServer as createHttpServer } from 'http';
import { WebSocketServer } from 'ws';
import Database from 'better-sqlite3';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

// ---------------------------------------------------------------------------
// Database setup
// ---------------------------------------------------------------------------

const db = new Database('data.db');
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'athlete',
    email TEXT NOT NULL DEFAULT '',
    category TEXT,
    grade TEXT,
    parent_id INTEGER
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    start_date TEXT NOT NULL,
    end_date TEXT,
    type TEXT NOT NULL DEFAULT 'practice',
    location TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS rsvps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'yes',
    UNIQUE(event_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS chat_rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    user_name TEXT NOT NULL,
    message TEXT NOT NULL,
    timestamp TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS forms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    file_name TEXT NOT NULL DEFAULT '',
    file_data TEXT,
    uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS albums (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS media_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    album_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    user_name TEXT NOT NULL,
    url TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'image',
    uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    user_name TEXT NOT NULL,
    details TEXT NOT NULL,
    timestamp TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ride_groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ride_group_members (
    group_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    PRIMARY KEY (group_id, user_id)
  );
`);

// Seed initial data if tables are empty
const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
if (userCount === 0) {
  // Users — Aaron Majors is head coach / admin, Jacob Majors is an athlete
  const insertUser = db.prepare('INSERT INTO users (name, role, email, category, grade) VALUES (?, ?, ?, ?, ?)');
  insertUser.run('Aaron Majors', 'admin',   'aaron@petalumamtb.org', null,      null);   // id=1
  insertUser.run('Sarah Mitchell', 'coach', 'sarah@petalumamtb.org', null,      null);   // id=2
  insertUser.run('Mike Thompson', 'parent', 'mike@example.com',      null,      null);   // id=3
  insertUser.run('Emma Thompson', 'athlete','emma@example.com',      'Varsity', '10th'); // id=4
  insertUser.run('Jake Davis',    'athlete','jake@example.com',      'JV',      '9th');  // id=5
  insertUser.run('Lily Chen',     'athlete','lily@example.com',      'Varsity', '11th'); // id=6
  insertUser.run('Noah Williams', 'athlete','noah@example.com',      'JV',      '8th');  // id=7
  insertUser.run('Jacob Majors',  'athlete','jacob@example.com',     'Varsity', '11th'); // id=8

  // Events
  const now = new Date();
  const insertEvent = db.prepare('INSERT INTO events (title, description, start_date, type, location) VALUES (?, ?, ?, ?, ?)');
  const future = (daysAhead: number, hour = 15, minute = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() + daysAhead);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };
  insertEvent.run('Tuesday Practice', 'Weekly skills and conditioning at Shiloh. Bring plenty of water and full protective gear!', future(2), 'practice', 'Shiloh Regional Wilderness, Petaluma');
  insertEvent.run('NorCal Race — Granite Bay', 'NICA NorCal race at Granite Bay Regional Park. All riders must check in by 7:00 AM. Race plates will be distributed at check-in.', future(5, 7, 0), 'race', 'Granite Bay Regional Park');
  insertEvent.run('Thursday Skills Practice', 'Trail skills focus — switchbacks, rock gardens, and technical descents. Helmets required.', future(4), 'practice', 'Helen Putnam Regional Park');
  insertEvent.run('End of Season Celebration', 'Post-season team party! Food, awards, and fun for the whole family. Come celebrate a great season.', future(14, 17, 0), 'meeting', 'Lucchesi Park Pavilion, Petaluma');
  insertEvent.run('Parent & Coach Meeting', 'Logistics for the upcoming race weekend. All parents and coaches please attend.', future(7, 18, 30), 'meeting', 'Petaluma Valley Community Center');
  insertEvent.run('NorCal Race — China Camp', 'Second race of the season at China Camp State Park. Shorter course, great for newer riders.', future(19, 7, 30), 'race', 'China Camp State Park, San Rafael');
  insertEvent.run('Saturday Ride — Lunch Ride', 'Casual group ride on the local trail network. All levels welcome, no drop policy.', future(9, 9, 0), 'practice', 'Shiloh Regional Wilderness, Petaluma');

  // Chat rooms
  const insertRoom = db.prepare('INSERT INTO chat_rooms (name) VALUES (?)');
  insertRoom.run('general');      // id=1
  insertRoom.run('coaches-only'); // id=2
  insertRoom.run('athletes');     // id=3
  insertRoom.run('race-day');     // id=4

  // Chat messages — Aaron sends most, Jacob responds
  const insertMsg = db.prepare('INSERT INTO chat_messages (room_id, user_id, user_name, message, timestamp) VALUES (?, ?, ?, ?, ?)');
  const ago = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString();

  // #general
  insertMsg.run(1, 1, 'Aaron Majors', 'Welcome everyone to the Petaluma Composite team chat! Excited for a great season.', ago(2880));
  insertMsg.run(1, 2, 'Sarah Mitchell', 'Thanks Coach Aaron! Looking forward to working with everyone this year.', ago(2800));
  insertMsg.run(1, 1, 'Aaron Majors', 'Reminder: Tuesday practice starts at 3pm sharp at Shiloh. Make sure you have your helmet and pads.', ago(1440));
  insertMsg.run(1, 8, 'Jacob Majors', 'Will the B group be doing the lower trail again or are we trying the ridge?', ago(1380));
  insertMsg.run(1, 1, 'Aaron Majors', 'We\'ll start on the lower trail to warm up then push to the ridge for the last hour. Good question Jacob.', ago(1320));
  insertMsg.run(1, 4, 'Emma Thompson', 'Can\'t wait! I\'ve been working on my switchbacks all week.', ago(1200));
  insertMsg.run(1, 1, 'Aaron Majors', 'Great to hear Emma. Everyone please make sure your race registration is submitted before Friday for Granite Bay.', ago(720));
  insertMsg.run(1, 8, 'Jacob Majors', 'Done, registered last night.', ago(700));
  insertMsg.run(1, 5, 'Jake Davis', 'Just submitted mine too!', ago(680));
  insertMsg.run(1, 1, 'Aaron Majors', 'Perfect. Also reminder that the medical waiver form is in the Forms section — every rider needs one on file.', ago(360));
  insertMsg.run(1, 6, 'Lily Chen', 'Already turned mine in at the first practice.', ago(300));
  insertMsg.run(1, 1, 'Aaron Majors', 'Thanks Lily. Jacob, Noah — can you two make sure yours are submitted this week?', ago(240));
  insertMsg.run(1, 8, 'Jacob Majors', 'On it, will do tonight.', ago(180));

  // #coaches-only
  insertMsg.run(2, 1, 'Aaron Majors', 'Sarah — can you lead the B group Thursday? I\'ll take A group up the ridge.', ago(500));
  insertMsg.run(2, 2, 'Sarah Mitchell', 'Absolutely, I\'ll plan a route for them that covers the rock section.', ago(450));
  insertMsg.run(2, 1, 'Aaron Majors', 'Perfect. Also we need to place the spare tube order before the Granite Bay race.', ago(400));
  insertMsg.run(2, 2, 'Sarah Mitchell', 'I\'ll take care of that today.', ago(350));

  // #athletes
  insertMsg.run(3, 8, 'Jacob Majors', 'Anyone want to get an extra ride in Sunday morning before the week starts?', ago(800));
  insertMsg.run(3, 4, 'Emma Thompson', 'I\'m in! What time?', ago(780));
  insertMsg.run(3, 8, 'Jacob Majors', 'How about 8am at Helen Putnam parking lot?', ago(760));
  insertMsg.run(3, 5, 'Jake Davis', 'Can\'t Sunday but have fun', ago(740));
  insertMsg.run(3, 6, 'Lily Chen', '8am works for me!', ago(720));
  insertMsg.run(3, 1, 'Aaron Majors', 'Nice initiative. Stay on the marked trails and let a parent know where you\'re going. Be safe out there.', ago(700));

  // #race-day
  insertMsg.run(4, 1, 'Aaron Majors', 'Granite Bay race day logistics: carpools leave from the Shiloh parking lot at 5:30 AM. Do NOT be late.', ago(300));
  insertMsg.run(4, 1, 'Aaron Majors', 'Race plates and numbers will be at my car. Warm up laps start at 8am before staging.', ago(280));
  insertMsg.run(4, 8, 'Jacob Majors', 'What category does the JV boys start in?', ago(260));
  insertMsg.run(4, 1, 'Aaron Majors', 'JV boys are Wave 3 — staging at 9:15 AM. Check the NICA site for exact wave order.', ago(240));
  insertMsg.run(4, 4, 'Emma Thompson', 'What should we eat before the race?', ago(220));
  insertMsg.run(4, 1, 'Aaron Majors', 'Good carbs the night before, light breakfast morning of. Bring snacks and at least 2 water bottles. Hydration is key.', ago(200));

  // Activities
  const insertActivity = db.prepare('INSERT INTO activities (type, user_name, details, timestamp) VALUES (?, ?, ?, ?)');
  insertActivity.run('roster',  'Aaron Majors',  'Set up team roster with initial members',                  ago(3000));
  insertActivity.run('event',   'Aaron Majors',  'Added "Tuesday Practice" to the calendar',                 ago(2900));
  insertActivity.run('event',   'Aaron Majors',  'Added "NorCal Race — Granite Bay" to the calendar',        ago(2800));
  insertActivity.run('chat',    'Aaron Majors',  'Posted in #general',                                       ago(2880));
  insertActivity.run('event',   'Aaron Majors',  'Added "Parent & Coach Meeting" to the calendar',           ago(700));
  insertActivity.run('chat',    'Jacob Majors',  'Posted in #athletes',                                      ago(800));
  insertActivity.run('form',    'Aaron Majors',  'Uploaded Medical Information & Liability Waiver',          ago(500));

  // Medical waiver form (plain-text fake PDF stored as base64 data URL)
  const waiverText = [
    'PETALUMA COMPOSITE MTB TEAM',
    'Medical Information & Liability Waiver — NORCAL NICA Season 2025',
    '═══════════════════════════════════════════════════════════',
    '',
    'ATHLETE INFORMATION',
    'Athlete Name:    ___________________________________________',
    'Date of Birth:   ___________________________________________',
    'Grade:           _______________  NICA Category: ____________',
    'School:          ___________________________________________',
    '',
    'PARENT / GUARDIAN INFORMATION',
    'Name:            ___________________________________________',
    'Relationship:    ___________________________________________',
    'Cell Phone:      ___________________________________________',
    'Email:           ___________________________________________',
    '',
    'EMERGENCY CONTACTS',
    'Primary:         _______________________  Phone: ____________',
    'Secondary:       _______________________  Phone: ____________',
    '',
    'PHYSICIAN INFORMATION',
    'Doctor Name:     ___________________________________________',
    'Practice:        ___________________________________________',
    'Phone:           ___________________________________________',
    '',
    'HEALTH INSURANCE',
    'Provider:        ___________________________________________',
    'Policy #:        ___________________________________________',
    'Group #:         ___________________________________________',
    '',
    'MEDICAL CONDITIONS / KNOWN ALLERGIES',
    'List any medical conditions, allergies, or current medications:',
    '_______________________________________________________________',
    '_______________________________________________________________',
    '',
    'LIABILITY WAIVER',
    'I, the undersigned parent/guardian, hereby grant permission for my',
    'athlete to participate in all Petaluma Composite MTB Team activities',
    'for the 2025 NORCAL NICA season. I understand that mountain biking',
    'carries inherent risks and agree to release the team, coaches, and',
    'NICA from any liability related to participation in team activities.',
    '',
    'Parent/Guardian Signature: _________________ Date: __________',
    'Print Name:                _________________',
    '',
    'Athlete Signature (if 18+):_________________ Date: __________',
    '',
    'Return completed form to: aaron@petalumamtb.org',
  ].join('\n');
  const waiverBase64 = 'data:text/plain;base64,' + Buffer.from(waiverText).toString('base64');
  db.prepare('INSERT INTO forms (title, description, file_name, file_data) VALUES (?, ?, ?, ?)').run(
    'Medical Information & Liability Waiver',
    'Required for all athletes. Must be on file before first ride. Return to Coach Aaron.',
    'petaluma-mtb-medical-waiver-2025.txt',
    waiverBase64
  );

  // Ride groups
  const insertGroup = db.prepare('INSERT INTO ride_groups (name, description) VALUES (?, ?)');
  const gA = insertGroup.run('A Group — Varsity', 'Advanced riders — ridge lines, technical descents, longer climbs.');
  const gB = insertGroup.run('B Group — JV', 'Intermediate riders — lower trails, skills focus, no drop policy.');
  const addMember = db.prepare('INSERT OR IGNORE INTO ride_group_members (group_id, user_id) VALUES (?, ?)');
  // A Group: Aaron, Jacob, Emma, Lily
  [1, 8, 4, 6].forEach(uid => addMember.run(gA.lastInsertRowid, uid));
  // B Group: Sarah, Jake, Noah
  [2, 5, 7].forEach(uid => addMember.run(gB.lastInsertRowid, uid));

  // Albums
  const insertAlbum = db.prepare('INSERT INTO albums (name, description) VALUES (?, ?)');
  insertAlbum.run('2025 Race Season', 'Photos and highlights from our race events.');
  insertAlbum.run('Practice Sessions', 'Training days at our local trails.');
  insertAlbum.run('Team Events', 'Team celebrations, meetings, and community events.');
}

// ---------------------------------------------------------------------------
// Express app + routes
// ---------------------------------------------------------------------------

const app = express();
app.use(express.json({ limit: '50mb' }));

function logActivity(type: string, userName: string, details: string) {
  db.prepare('INSERT INTO activities (type, user_name, details) VALUES (?, ?, ?)').run(type, userName, details);
}

// --- Users ---
app.get('/api/users', (_req, res) => {
  const users = db.prepare('SELECT id, name, role, email, category, grade, parent_id as parentId FROM users').all();
  res.json(users);
});

app.post('/api/users', (req, res) => {
  const { name, role, email, category, grade, parentId, adminUserName } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });
  const result = db.prepare(
    'INSERT INTO users (name, role, email, category, grade, parent_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, role || 'athlete', email || '', category || null, grade || null, parentId || null);
  logActivity('roster', adminUserName || 'Admin', `Added new ${role || 'athlete'}: ${name}`);
  res.json({ id: result.lastInsertRowid, name, role, email, category, grade, parentId });
});

app.put('/api/users/:id', (req, res) => {
  const { name, role, email, category, grade, adminUserName } = req.body;
  db.prepare(
    'UPDATE users SET name=?, role=?, email=?, category=?, grade=? WHERE id=?'
  ).run(name, role, email || '', category || null, grade || null, req.params.id);
  logActivity('roster', adminUserName || 'Admin', `Updated user: ${name}`);
  res.json({ success: true });
});

app.post('/api/users/import', (req, res) => {
  const { names } = req.body as { names: string[] };
  if (!Array.isArray(names)) return res.status(400).json({ error: 'names must be an array' });
  const insert = db.prepare('INSERT INTO users (name, role, email) VALUES (?, ?, ?)');
  const insertMany = db.transaction((names: string[]) => {
    for (const name of names) {
      insert.run(name.trim(), 'athlete', '');
    }
  });
  insertMany(names);
  logActivity('roster', 'Admin', `Bulk imported ${names.length} athletes`);
  res.json({ success: true, count: names.length });
});

// --- Events ---
app.get('/api/events', (_req, res) => {
  const events = db.prepare('SELECT * FROM events ORDER BY start_date ASC').all();
  res.json(events);
});

app.post('/api/events', (req, res) => {
  const { title, description, start_date, end_date, type, location, userName } = req.body;
  if (!title || !start_date) return res.status(400).json({ error: 'title and start_date are required' });
  const result = db.prepare(
    'INSERT INTO events (title, description, start_date, end_date, type, location) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(title, description || '', start_date, end_date || null, type || 'practice', location || '');
  logActivity('event', userName || 'Admin', `Added event: ${title}`);
  res.json({ id: result.lastInsertRowid, title, description, start_date, end_date, type, location });
});

app.put('/api/events/:id', (req, res) => {
  const { title, description, start_date, end_date, type, location, userName } = req.body;
  db.prepare(
    'UPDATE events SET title=?, description=?, start_date=?, end_date=?, type=?, location=? WHERE id=?'
  ).run(title, description || '', start_date, end_date || null, type || 'practice', location || '', req.params.id);
  logActivity('event', userName || 'Admin', `Updated event: ${title}`);
  res.json({ success: true });
});

app.delete('/api/events/:id', (req, res) => {
  db.prepare('DELETE FROM events WHERE id=?').run(req.params.id);
  db.prepare('DELETE FROM rsvps WHERE event_id=?').run(req.params.id);
  res.json({ success: true });
});

// --- RSVPs ---
app.get('/api/events/rsvps/:eventId', (req, res) => {
  const rsvps = db.prepare(`
    SELECT r.id, r.event_id as eventId, r.user_id as userId, r.status, u.name as user_name
    FROM rsvps r JOIN users u ON r.user_id = u.id
    WHERE r.event_id = ?
  `).all(req.params.eventId);
  res.json(rsvps);
});

app.post('/api/events/rsvp', (req, res) => {
  const { eventId, userId, status } = req.body;
  db.prepare(`
    INSERT INTO rsvps (event_id, user_id, status) VALUES (?, ?, ?)
    ON CONFLICT(event_id, user_id) DO UPDATE SET status=excluded.status
  `).run(eventId, userId, status);
  res.json({ success: true });
});

// --- Forms ---
app.get('/api/forms', (_req, res) => {
  const forms = db.prepare('SELECT id, title, description, file_name, uploaded_at FROM forms ORDER BY uploaded_at DESC').all();
  res.json(forms);
});

app.post('/api/forms', (req, res) => {
  const { title, description, fileName, fileData, userName } = req.body;
  if (!title) return res.status(400).json({ error: 'title is required' });
  const result = db.prepare(
    'INSERT INTO forms (title, description, file_name, file_data) VALUES (?, ?, ?, ?)'
  ).run(title, description || '', fileName || '', fileData || null);
  logActivity('form', userName || 'Admin', `Uploaded form: ${title}`);
  res.json({ id: result.lastInsertRowid, title, description, file_name: fileName });
});

app.get('/api/forms/download/:id', (req, res) => {
  const form = db.prepare('SELECT file_data as fileData, file_name as fileName FROM forms WHERE id=?').get(req.params.id) as { fileData: string | null; fileName: string } | undefined;
  if (!form) return res.status(404).json({ error: 'Form not found' });
  res.json(form);
});

app.delete('/api/forms/:id', (req, res) => {
  db.prepare('DELETE FROM forms WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// --- Albums ---
app.get('/api/albums', (_req, res) => {
  const albums = db.prepare('SELECT * FROM albums ORDER BY created_at DESC').all();
  res.json(albums);
});

app.post('/api/albums', (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const result = db.prepare('INSERT INTO albums (name, description) VALUES (?, ?)').run(name, description || '');
  res.json({ id: result.lastInsertRowid, name, description });
});

// --- Media ---
app.get('/api/media/:albumId', (req, res) => {
  const items = db.prepare(`
    SELECT id, album_id, user_id, user_name, url, type, uploaded_at
    FROM media_items WHERE album_id=? ORDER BY uploaded_at DESC
  `).all(req.params.albumId);
  res.json(items);
});

// Also handle the alternate URL the frontend uses after upload
app.get('/api/media/items/:albumId', (req, res) => {
  const items = db.prepare(`
    SELECT id, album_id, user_id, user_name, url, type, uploaded_at
    FROM media_items WHERE album_id=? ORDER BY uploaded_at DESC
  `).all(req.params.albumId);
  res.json(items);
});

app.post('/api/media', (req, res) => {
  const { albumId, userId, userName, url, type } = req.body;
  if (!albumId || !url) return res.status(400).json({ error: 'albumId and url are required' });
  const result = db.prepare(
    'INSERT INTO media_items (album_id, user_id, user_name, url, type) VALUES (?, ?, ?, ?, ?)'
  ).run(albumId, userId || 0, userName || 'Unknown', url, type || 'image');
  logActivity('media', userName || 'Unknown', `Uploaded ${type || 'image'} to album`);
  res.json({ id: result.lastInsertRowid });
});

// --- Chat rooms ---
app.get('/api/chat/rooms', (_req, res) => {
  const rooms = db.prepare('SELECT * FROM chat_rooms ORDER BY id ASC').all();
  res.json(rooms);
});

app.post('/api/chat/rooms', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const result = db.prepare('INSERT INTO chat_rooms (name) VALUES (?)').run(name);
  res.json({ id: result.lastInsertRowid, name });
});

// --- Chat messages ---
app.get('/api/chat/messages/:roomId', (req, res) => {
  const messages = db.prepare(`
    SELECT id, room_id as roomId, user_id as userId, user_name, message, timestamp
    FROM chat_messages WHERE room_id=? ORDER BY timestamp ASC LIMIT 200
  `).all(req.params.roomId);
  res.json(messages);
});

// --- Ride Groups ---
app.get('/api/ride-groups', (_req, res) => {
  const groups = db.prepare('SELECT * FROM ride_groups ORDER BY created_at ASC').all() as any[];
  const membersStmt = db.prepare('SELECT user_id FROM ride_group_members WHERE group_id=?');
  const result = groups.map(g => ({ ...g, member_ids: (membersStmt.all(g.id) as any[]).map((m: any) => m.user_id) }));
  res.json(result);
});

app.post('/api/ride-groups', (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const result = db.prepare('INSERT INTO ride_groups (name, description) VALUES (?, ?)').run(name, description || '');
  res.json({ id: result.lastInsertRowid, name, description: description || '', member_ids: [], created_at: new Date().toISOString() });
});

app.put('/api/ride-groups/:id', (req, res) => {
  const { name, description } = req.body;
  db.prepare('UPDATE ride_groups SET name=?, description=? WHERE id=?').run(name, description || '', req.params.id);
  res.json({ success: true });
});

app.delete('/api/ride-groups/:id', (req, res) => {
  db.prepare('DELETE FROM ride_group_members WHERE group_id=?').run(req.params.id);
  db.prepare('DELETE FROM ride_groups WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

app.post('/api/ride-groups/:id/members', (req, res) => {
  const { userId } = req.body;
  db.prepare('INSERT OR IGNORE INTO ride_group_members (group_id, user_id) VALUES (?, ?)').run(req.params.id, userId);
  res.json({ success: true });
});

app.delete('/api/ride-groups/:id/members/:userId', (req, res) => {
  db.prepare('DELETE FROM ride_group_members WHERE group_id=? AND user_id=?').run(req.params.id, req.params.userId);
  res.json({ success: true });
});

// --- Activities ---
app.get('/api/activities', (_req, res) => {
  const activities = db.prepare('SELECT * FROM activities ORDER BY timestamp DESC LIMIT 50').all();
  res.json(activities);
});

// ---------------------------------------------------------------------------
// Start everything
// ---------------------------------------------------------------------------

async function start() {
  // Create Vite dev server in middleware mode so Express serves both API + frontend
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const httpServer = createHttpServer(app);

  // WebSocket server for real-time chat
  const wss = new WebSocketServer({ server: httpServer });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'chat' && msg.roomId && msg.text) {
          const timestamp = new Date().toISOString();
          const saved = db.prepare(
            'INSERT INTO chat_messages (room_id, user_id, user_name, message, timestamp) VALUES (?, ?, ?, ?, ?)'
          ).run(msg.roomId, msg.userId || 0, msg.userName || 'Anonymous', msg.text, timestamp);

          const broadcast = JSON.stringify({
            type: 'chat',
            id: saved.lastInsertRowid,
            roomId: msg.roomId,
            userId: msg.userId,
            user_name: msg.userName || 'Anonymous',
            message: msg.text,
            timestamp,
          });

          // Broadcast to all connected clients
          wss.clients.forEach((client) => {
            if (client.readyState === 1) {
              client.send(broadcast);
            }
          });
        }
      } catch {
        // Ignore malformed messages
      }
    });
  });

  httpServer.listen(PORT, () => {
    console.log(`\n  Petaluma Composite MTB app running at http://localhost:${PORT}\n`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
