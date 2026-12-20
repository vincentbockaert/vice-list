import express from 'express';
import { ViceDatabase } from './db.ts';
import type { ViceState } from '../src/types/vice.ts';

const PORT = Number(process.env.PORT || 3001);
const db = new ViceDatabase(process.env.VICE_DB_PATH);

const app = express();
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, storage: 'sqlite', dbPath: db.dbPath });
});

app.get('/api/state', (_req, res) => {
  const { state, penalties } = db.evaluateDailyKarma();
  res.json({ ...state, overduePenalties: penalties });
});

app.post('/api/undo', (_req, res) => {
  const restored = db.undo();
  if (!restored) {
    res.status(404).json({ error: 'Nothing to undo' });
    return;
  }
  res.json(restored);
});

app.post('/api/tasks', (req, res) => {
  const created = db.createTask(req.body);
  res.status(201).json(created);
});

app.patch('/api/tasks/:id', (req, res) => {
  const updated = db.updateTask(req.params.id, req.body);
  if (!updated) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  res.json(updated);
});

app.delete('/api/tasks/:id', (req, res) => {
  const result = db.deleteTask(req.params.id);
  if (!result) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  res.json(result);
});

app.post('/api/tasks/:id/toggle', (req, res) => {
  const heistBonus =
    typeof req.body?.heistBonus === 'number' ? req.body.heistBonus : 0;
  const result = db.toggleTaskComplete(req.params.id, heistBonus);
  if (!result) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  res.json(result);
});

app.post('/api/tasks/:id/subtasks/:subtaskId/toggle', (req, res) => {
  const updated = db.toggleSubtask(req.params.id, req.params.subtaskId);
  if (!updated) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }
  res.json(updated);
});

app.post('/api/operations', (req, res) => {
  const created = db.createOperation(req.body);
  res.status(201).json(created);
});

app.delete('/api/operations/:id', (req, res) => {
  db.deleteOperation(req.params.id);
  res.json({ ok: true });
});

app.post('/api/contacts', (req, res) => {
  const created = db.createContact(req.body);
  res.status(201).json(created);
});

app.patch('/api/contacts/:id', (req, res) => {
  const updated = db.updateContact(req.params.id, req.body);
  if (!updated) {
    res.status(404).json({ error: 'Contact not found' });
    return;
  }
  res.json(updated);
});

app.post('/api/contacts/:id/reset-bond', (req, res) => {
  const next = db.resetContactBond(req.params.id);
  if (!next) {
    res.status(404).json({ error: 'Contact not found' });
    return;
  }
  res.json(next);
});

app.delete('/api/contacts/:id', (req, res) => {
  db.deleteContact(req.params.id);
  res.json({ ok: true });
});

app.post('/api/contacts/:id/messages', (req, res) => {
  const created = db.addChatMessage({
    ...req.body,
    contactId: req.params.id,
  });
  res.status(201).json(created);
});

app.patch('/api/contacts/:id/messages/:msgId', (req, res) => {
  const status = req.body?.proposalStatus;
  if (status !== 'accepted' && status !== 'declined') {
    res.status(400).json({ error: 'Invalid proposalStatus' });
    return;
  }
  const updated = db.updateChatMessageProposal(req.params.msgId, status);
  if (!updated) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }
  res.json(updated);
});

app.delete('/api/contacts/:id/messages/:msgId', (req, res) => {
  db.deleteChatMessage(req.params.msgId);
  res.json({ ok: true });
});

app.delete('/api/contacts/:id/messages', (req, res) => {
  db.clearContactChat(req.params.id);
  res.json({ ok: true });
});

app.patch('/api/settings', (req, res) => {
  if (typeof req.body?.soundEnabled === 'boolean') {
    db.setSoundEnabled(req.body.soundEnabled);
  }
  if (typeof req.body?.bondCoolingEnabled === 'boolean') {
    db.setBondCoolingEnabled(req.body.bondCoolingEnabled);
  }
  if (typeof req.body?.adminMode === 'boolean') {
    db.setAdminMode(req.body.adminMode);
  }
  res.json({ ok: true });
});

app.patch('/api/profile', (req, res) => {
  const updated = db.updatePlayerProfile(req.body || {});
  res.json(updated);
});

app.post('/api/state/import', (req, res) => {
  const body = req.body as ViceState;
  if (!body || !Array.isArray(body.tasks) || !Array.isArray(body.contacts)) {
    res.status(400).json({ error: 'Invalid Vice List backup format.' });
    return;
  }
  const next = db.replaceFullState(body);
  res.json(next);
});

app.post('/api/state/clear', (_req, res) => {
  res.json(db.clearAllTasks());
});

app.post('/api/state/reset', (_req, res) => {
  res.json(db.resetSeedData());
});

app.listen(PORT, () => {
  console.log(`[Vice List API] SQLite backend listening on http://localhost:${PORT}`);
  console.log(`[Vice List API] Database file: ${db.dbPath}`);
});
