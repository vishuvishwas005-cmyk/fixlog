import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import app from '../src/app.js';
import Bug from '../src/models/Bug.js';

const CAUSE_MESSAGE = 'Cause is required to resolve a bug';
const FIX_MESSAGE = 'Fix is required to resolve a bug';

let mongoServer;
let httpServer;
let baseUrl;

// Start a temporary database and the API. The real database is never used.
before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  // Port 0 means "pick any free port".
  await new Promise((resolve, reject) => {
    httpServer = app.listen(0, '127.0.0.1', (error) => (error ? reject(error) : resolve()));
  });
  baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
});

// Every test starts with an empty database.
beforeEach(async () => {
  await Bug.deleteMany({});
});

// If before() failed halfway, some of these were never started.
after(async () => {
  if (httpServer?.listening) {
    await new Promise((resolve) => {
      httpServer.close(resolve);
      httpServer.closeAllConnections();
    });
  }
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

// ---------- Helpers ----------

// Sends a request and returns the status and the JSON body (null when empty).
async function send(method, path, data) {
  const options = { method };
  if (data !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(data);
  }
  const res = await fetch(baseUrl + path, options);
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

// A correct bug. Pass only the fields that matter for the test.
// A field set to undefined is not sent at all.
function bugData(changes = {}) {
  return {
    title: 'Cart total is wrong',
    description: 'The total does not change',
    project: 'Shop',
    severity: 'High',
    owner: 'Asha',
    ...changes,
  };
}

async function createBug(changes) {
  const { status, body } = await send('POST', '/api/bugs', bugData(changes));
  assert.equal(status, 201);
  return body;
}

// Writes straight to the database, because the Bug model sets its own dates.
async function insertBug(changes) {
  const createdAt = new Date('2026-01-01T10:00:00Z');
  const result = await Bug.collection.insertOne({
    ...bugData(),
    status: 'Open',
    cause: '',
    fix: '',
    resolvedAt: null,
    createdAt,
    updatedAt: createdAt,
    ...changes,
  });
  return result.insertedId.toString();
}

function insertResolvedBug(changes) {
  return insertBug({
    status: 'Resolved',
    cause: 'Old cause',
    fix: 'Old fix',
    resolvedAt: new Date('2026-01-02T10:00:00Z'),
    ...changes,
  });
}

// Lists bugs and returns only their titles. URLSearchParams encodes special characters.
async function listTitles(query) {
  const { status, body } = await send('GET', `/api/bugs?${new URLSearchParams(query)}`);
  assert.equal(status, 200);
  return body.map((bug) => bug.title);
}

// ---------- Tests ----------

describe('Create a bug', () => {
  test('saves the bug and fills in the defaults', async () => {
    const { status, body } = await send('POST', '/api/bugs', bugData());

    assert.equal(status, 201);
    assert.equal(body.title, 'Cart total is wrong');
    assert.equal(body.owner, 'Asha');
    assert.equal(body.status, 'Open');
    assert.equal(body.cause, '');
    assert.equal(body.fix, '');
    assert.equal(body.resolvedAt, null);
    assert.ok(body.createdAt);

    const saved = await send('GET', `/api/bugs/${body._id}`);
    assert.equal(saved.status, 200);
    assert.deepEqual(saved.body, body);
  });

  for (const [name, owner] of [
    ['missing', undefined],
    ['empty', ''],
    ['only spaces', '   '],
  ]) {
    test(`refuses a bug when the owner is ${name}`, async () => {
      const { status, body } = await send('POST', '/api/bugs', bugData({ owner }));

      assert.equal(status, 400);
      assert.equal(body.errors.owner, 'Every bug must have an owner');
      assert.equal(await Bug.countDocuments(), 0);
    });
  }
});

describe('Resolve a bug', () => {
  // Each case: what is sent, and the exact errors that must come back.
  const cases = [
    ['cause and fix are missing', {}, { cause: CAUSE_MESSAGE, fix: FIX_MESSAGE }],
    ['only the cause is missing', { fix: 'Add a check' }, { cause: CAUSE_MESSAGE }],
    ['only the fix is missing', { cause: 'No check' }, { fix: FIX_MESSAGE }],
    [
      'cause and fix are only spaces',
      { cause: '   ', fix: '   ' },
      { cause: CAUSE_MESSAGE, fix: FIX_MESSAGE },
    ],
  ];

  for (const [name, fields, errors] of cases) {
    test(`create is refused when ${name}`, async () => {
      const data = bugData({ status: 'Resolved', ...fields });
      const { status, body } = await send('POST', '/api/bugs', data);

      assert.equal(status, 400);
      assert.deepEqual(body.errors, errors);
      assert.equal(await Bug.countDocuments(), 0);
    });

    test(`update is refused when ${name}`, async () => {
      const bug = await createBug();
      const { status, body } = await send('PUT', `/api/bugs/${bug._id}`, {
        status: 'Resolved',
        ...fields,
      });

      assert.equal(status, 400);
      assert.deepEqual(body.errors, errors);

      // The saved bug must not change.
      const saved = await send('GET', `/api/bugs/${bug._id}`);
      assert.equal(saved.body.status, 'Open');
    });
  }

  test('sets resolvedAt when a bug is resolved', async () => {
    const bug = await createBug();

    const start = Date.now();
    const { status, body } = await send('PUT', `/api/bugs/${bug._id}`, {
      status: 'Resolved',
      cause: 'No check',
      fix: 'Add a check',
    });
    const end = Date.now();

    assert.equal(status, 200);
    assert.equal(body.status, 'Resolved');
    const resolvedAt = new Date(body.resolvedAt).getTime();
    assert.ok(resolvedAt >= start && resolvedAt <= end);
  });

  test('sets resolvedAt when a bug is created as Resolved', async () => {
    const bug = await createBug({ status: 'Resolved', cause: 'No check', fix: 'Add a check' });

    assert.ok(bug.resolvedAt);
  });

  test('keeps resolvedAt when a Resolved bug is edited', async () => {
    const id = await insertResolvedBug();

    // The status is sent again, even though it did not change.
    const { status, body } = await send('PUT', `/api/bugs/${id}`, {
      status: 'Resolved',
      fix: 'Better fix',
    });

    assert.equal(status, 200);
    assert.equal(body.fix, 'Better fix');
    assert.equal(body.resolvedAt, '2026-01-02T10:00:00.000Z');
  });

  for (const newStatus of ['Open', 'In Progress']) {
    test(`clears resolvedAt when a bug goes back to ${newStatus}`, async () => {
      const id = await insertResolvedBug();

      const { status } = await send('PUT', `/api/bugs/${id}`, { status: newStatus });
      assert.equal(status, 200);

      const saved = await send('GET', `/api/bugs/${id}`);
      assert.equal(saved.body.status, newStatus);
      assert.equal(saved.body.resolvedAt, null);
    });
  }
});

describe('Search bugs', () => {
  test('looks in title, cause and fix and ignores capital letters', async () => {
    await createBug({ title: 'TIMEOUT on login' });
    await createBug({ title: 'In the cause', cause: 'Database Timeout' });
    await createBug({ title: 'In the fix', fix: 'Use a longer timeout' });
    await createBug({ title: 'Something else' });

    const titles = await listTitles({ search: 'TimeOut' });
    assert.deepEqual(titles.sort(), ['In the cause', 'In the fix', 'TIMEOUT on login']);
  });

  // Each character must find only the bug that really contains it.
  for (const character of ['(', ')', '*', '[', ']', '.', '$', '\\', '+', '?', '^', '|', '{', '}']) {
    test(`treats ${character} as normal text`, async () => {
      await createBug({ title: `Price ${character} broken` });
      await createBug({ title: 'Plain title' });

      assert.deepEqual(await listTitles({ search: character }), [`Price ${character} broken`]);
    });
  }

  test('does not fail on a hidden null character', async () => {
    await createBug();

    assert.deepEqual(await listTitles({ search: '\0' }), []);
  });
});

describe('Filter bugs', () => {
  // Newest first: Third, Second, First.
  beforeEach(async () => {
    await insertBug({ title: 'First login', createdAt: new Date('2026-01-01') });
    await insertBug({ title: 'Third login', severity: 'Low', createdAt: new Date('2026-01-03') });
    await insertResolvedBug({ title: 'Second page', createdAt: new Date('2026-01-02') });
  });

  // Each case: what is asked, and the titles that must come back, in order.
  for (const [name, query, expected] of [
    ['no filter returns all, newest first', {}, ['Third login', 'Second page', 'First login']],
    ['status', { status: 'Open' }, ['Third login', 'First login']],
    ['severity', { severity: 'High' }, ['Second page', 'First login']],
    ['status and severity', { status: 'Open', severity: 'High' }, ['First login']],
    ['search and severity', { search: 'login', severity: 'Low' }, ['Third login']],
    ['search and status', { search: 'login', status: 'Resolved' }, []],
    [
      'empty values count as not sent',
      { search: '', status: '', severity: '' },
      ['Third login', 'Second page', 'First login'],
    ],
  ]) {
    test(name, async () => {
      assert.deepEqual(await listTitles(query), expected);
    });
  }

  for (const [query, message] of [
    ['status=Closed', 'Status must be one of: Open, In Progress, Resolved'],
    ['severity=Huge', 'Severity must be one of: Low, Medium, High, Critical'],
    ['status=Open&status=Open', 'Send status only once'],
    ['severity=Low&severity=High', 'Send severity only once'],
    ['search=a&search=b', 'Send search only once'],
  ]) {
    test(`refuses ?${query}`, async () => {
      const { status, body } = await send('GET', `/api/bugs?${query}`);

      assert.equal(status, 400);
      assert.equal(body.message, message);
    });
  }
});

describe('Similar past fixes', () => {
  test('returns only Resolved bugs with a similar title', async () => {
    await insertResolvedBug({ title: 'Login page crashes', fix: 'Check the token' });
    await insertResolvedBug({ title: 'Wrong invoice colour' });
    await insertBug({ title: 'Login page crashes again' });

    const { status, body } = await send('GET', '/api/bugs/similar?title=login%20crashes');

    assert.equal(status, 200);
    assert.deepEqual(body.map((bug) => bug.title), ['Login page crashes']);
    assert.equal(body[0].fix, 'Check the token');
  });

  test('returns at most 3 bugs, best match first', async () => {
    // Only half of the words in the search match this one.
    await insertResolvedBug({ title: 'Login button colour faded' });
    for (let i = 0; i < 3; i++) await insertResolvedBug({ title: 'Login page crashes' });

    const { body } = await send('GET', '/api/bugs/similar?title=login%20crashes');

    assert.deepEqual(body.map((bug) => bug.title), Array(3).fill('Login page crashes'));
  });

  for (const query of ['', '?title=', '?title=%20%20']) {
    test(`needs a title: "${query}"`, async () => {
      const { status, body } = await send('GET', `/api/bugs/similar${query}`);

      assert.equal(status, 400);
      assert.equal(body.message, 'Title is required');
    });
  }
});

describe('Stats', () => {
  test('returns zeros and null when there are no bugs', async () => {
    const { status, body } = await send('GET', '/api/stats');

    assert.equal(status, 200);
    assert.deepEqual(body, { openBugs: 0, criticalOpenBugs: 0, averageFixHours: null });
  });

  test('counts open bugs and works out the average fix time', async () => {
    await insertBug({ severity: 'Critical' });
    await insertBug({ severity: 'Critical', status: 'In Progress' });
    await insertBug({ severity: 'Low' });

    // Fixed in 2, 3 and 5 hours: the average is 3.33..., rounded to 3.3.
    await insertResolvedBug({ severity: 'Critical', resolvedAt: new Date('2026-01-01T12:00:00Z') });
    await insertResolvedBug({ resolvedAt: new Date('2026-01-01T13:00:00Z') });
    await insertResolvedBug({ resolvedAt: new Date('2026-01-01T15:00:00Z') });
    // No date, so it must be skipped.
    await insertResolvedBug({ resolvedAt: null });

    const { body } = await send('GET', '/api/stats');
    assert.deepEqual(body, { openBugs: 3, criticalOpenBugs: 2, averageFixHours: 3.3 });
  });

  test('average is null when no Resolved bug has a date', async () => {
    await insertResolvedBug({ resolvedAt: null });

    const { body } = await send('GET', '/api/stats');
    assert.equal(body.averageFixHours, null);
  });
});

describe('Delete a bug', () => {
  test('removes only that bug', async () => {
    const bug = await createBug();
    const other = await createBug({ title: 'Keep me' });

    const { status, body } = await send('DELETE', `/api/bugs/${bug._id}`);
    assert.equal(status, 204);
    assert.equal(body, null);

    assert.equal((await send('GET', `/api/bugs/${bug._id}`)).status, 404);
    assert.equal((await send('GET', `/api/bugs/${other._id}`)).status, 200);
  });
});

describe('Missing bug and bad id', () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    // Only PUT sends a body.
    const data = method === 'PUT' ? { title: 'New title' } : undefined;

    test(`${method} returns 404 for a missing bug`, async () => {
      const missingId = new mongoose.Types.ObjectId();
      const { status, body } = await send(method, `/api/bugs/${missingId}`, data);

      assert.equal(status, 404);
      assert.equal(body.message, 'Bug not found');
    });

    test(`${method} returns 400 for a bad id`, async () => {
      const { status, body } = await send(method, '/api/bugs/not-an-id', data);

      assert.equal(status, 400);
      assert.equal(body.message, 'Bug id is not valid');
    });
  }
});
