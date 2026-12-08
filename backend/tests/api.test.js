import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createApp } from '../app.js';
import { jwtSecret } from '../config/security.js';
import { ownedResource, ownerFilter } from '../utils/ownedResource.js';
import AuditLog from '../models/AuditLog.js';
import User from '../models/User.js';
import Dataset from '../models/Dataset.js';
import SynthesisJob from '../models/SynthesisJob.js';
import EvaluationReport from '../models/EvaluationReport.js';
import ExperimentRecipe from '../models/ExperimentRecipe.js';
import { profileRawData } from '../services/profilingService.js';
import { normalizeExportPayload, buildCsvString, buildSqlDump } from '../controllers/exportController.js';
import { reportWithValidity } from '../controllers/evaluationController.js';
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'isolated-test-secret-not-for-deployment-0123456789';
const userId = 'aaaaaaaaaaaaaaaaaaaaaaaa',
  resourceId = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const token = jwt.sign({
  id: userId
}, process.env.JWT_SECRET);
const query = value => ({
  select() {
    return this;
  },
  lean() {
    return Promise.resolve(value);
  },
  then(resolve, reject) {
    return Promise.resolve(value).then(resolve, reject);
  }
});

test('dataset inspection compares saved profiles and enforces ownership on both datasets', async t => {
  const baselineId = 'cccccccccccccccccccccccc';
  const current = { _id: resourceId, name:'Current', rowCount:10, targetColumn:'score',
    headers:['score','new'], columns:[{ name:'score', dataType:'numeric', mean:0, nullCount:2, missingPct:20, uniqueCount:1 }] };
  const original = { _id: baselineId, name:'Original', rowCount:20, headers:['score','old'],
    columns:[{ name:'score', dataType:'numeric', mean:3, nullCount:0, missingPct:0, uniqueCount:5 }] };
  t.mock.method(User, 'findById', () => query({ _id:userId }));
  t.mock.method(Dataset, 'findOne', filter => {
    assert.equal(filter.createdBy, userId);
    return query(filter._id === resourceId ? current : filter._id === baselineId ? original : null);
  });
  const request = await serve(t);
  const url = '/api/datasets/' + resourceId + '/inspection';
  assert.equal((await request(url)).status, 401);
  const result = await request(url + '?baseline=' + baselineId, 'GET', undefined, true);
  assert.equal(result.status, 200);
  const [score, added, removed] = result.body.data.columns;
  assert.equal(score.meanDelta, -3);
  assert.equal(score.missingDeltaPoints, 20);
  assert.ok(score.issues.includes('Missing prediction target'));
  assert.equal(added.change, 'Added');
  assert.equal(removed.change, 'Removed');
  assert.equal((await request(url + '?baseline=dddddddddddddddddddddddd','GET',undefined,true)).status,404);
});
async function serve(t) {
  const server = createApp().listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return async (path, method = 'GET', body, authenticated = false) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(authenticated ? {
          Authorization: `Bearer ${token}`
        } : {})
      },
      ...(body ? {
        body: JSON.stringify(body)
      } : {})
    });
    return {
      status: response.status,
      body: await response.json()
    };
  };
}
test('every data endpoint and compatibility alias rejects anonymous access', async t => {
  const request = await serve(t);
  const endpoints = [['/api/datasets'], ['/api/datasets/upload', 'POST'], ['/api/datasets/sample', 'POST'], [`/api/datasets/${resourceId}`, 'DELETE'], ['/api/synthesis/jobs'], ['/api/synthesis/run', 'POST'], [`/api/synthesis/jobs/${resourceId}`, 'DELETE'], ['/api/evaluation/reports'], ['/api/evaluation/audit', 'POST'], ['/api/evaluation/tstr', 'POST'], [`/api/evaluation/reports/${resourceId}`, 'DELETE'], ['/api/export/logs'], ['/api/export/csv', 'POST'], ['/api/export/json', 'POST'], ['/api/export/sql', 'POST'], ['/api/synthesize', 'POST'], ['/api/audit', 'POST'], ['/api/benchmark/tstr', 'POST']];
  for (const [path, method] of endpoints) assert.equal((await request(path, method)).status, 401, path);
});
test('authentication alone does not permit cross-user resource access through direct or indirect endpoints', async t => {
  t.mock.method(User, 'findById', () => query({
    _id: userId,
    role: 'user'
  }));
  const inspected = [];
  for (const Model of [Dataset, SynthesisJob, EvaluationReport]) t.mock.method(Model, 'findOne', filter => {
    inspected.push(filter);
    return query(null);
  });
  const originalState = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => {
    mongoose.connection.readyState = originalState;
  });
  const request = await serve(t);
  for (const [path, method, body] of [[`/api/datasets/${resourceId}`, 'GET'], [`/api/datasets/${resourceId}`, 'DELETE'], [`/api/synthesis/jobs/${resourceId}`, 'GET'], [`/api/evaluation/reports/${resourceId}`, 'GET'], ['/api/synthesize', 'POST', {
    datasetId: resourceId
  }], ['/api/audit', 'POST', {
    datasetId: resourceId
  }], ['/api/audit', 'POST', {
    syntheticJobId: resourceId
  }], ['/api/benchmark/tstr', 'POST', {
    datasetId: resourceId
  }], ['/api/export/json', 'POST', {
    jobId: resourceId
  }]]) assert.equal((await request(path, method, body, true)).status, 404, path);
  assert.equal(inspected.length, 9);
  assert.ok(inspected.every(filter => filter.createdBy === userId && filter._id === resourceId));
});
test('job deletion scopes the actual mutation to its owner', async t => {
  t.mock.method(User, 'findById', () => query({
    _id: userId
  }));
  let filter;
  t.mock.method(SynthesisJob, 'deleteOne', input => {
    filter = input;
    return Promise.resolve({
      deletedCount: 0
    });
  });
  const request = await serve(t);
  assert.equal((await request(`/api/synthesis/jobs/${resourceId}`, 'DELETE', undefined, true)).status, 404);
  assert.deepEqual(filter, {
    _id: resourceId,
    createdBy: userId
  });
});
test('ownerless records cannot be claimed and invalid IDs are rejected', async () => {
  assert.throws(() => ownerFilter(null), /Authentication/);
  const Model = {
    findOne(filter) {
      assert.equal(filter.createdBy, userId);
      return query(null);
    }
  };
  await assert.rejects(ownedResource(Model, resourceId, {
    _id: userId
  }), /not found/);
  await assert.rejects(ownedResource(Model, 'bad-id', {
    _id: userId
  }), /not found/);
});
test('job export resolves owner and ignores caller-provided headers/data', async t => {
  t.mock.method(SynthesisJob, 'findOne', filter => {
    assert.equal(filter.createdBy, userId);
    return query({
      headers: ['safe'],
      syntheticData: [[1]]
    });
  });
  const result = await normalizeExportPayload({
    jobId: resourceId,
    headers: ['override'],
    data: [[999]]
  }, {
    _id: userId
  });
  assert.deepEqual(result.headers, ['safe']);
  assert.deepEqual(result.data, [[1]]);
});
test('invalid compute requests return 400 without saving jobs', async t => {
  t.mock.method(User, 'findById', () => query({
    _id: userId
  }));
  t.mock.method(SynthesisJob, 'create', () => assert.fail('Invalid request must not persist'));
  const request = await serve(t);
  assert.equal((await request('/api/synthesize', 'POST', {
    headers: ['x'],
    data: [[1]],
    rowCount: -1
  }, true)).status, 400);
  assert.equal((await request('/api/benchmark/tstr', 'POST', {
    syntheticData: [[1]]
  }, true)).status, 400);
});
test('JWT configuration fails closed for missing or published defaults', () => {
  const original = process.env.JWT_SECRET;
  try {
    delete process.env.JWT_SECRET;
    assert.throws(jwtSecret, /JWT_SECRET/);
    process.env.JWT_SECRET = 'dataforge_super_secure_jwt_secret_key_2026_production';
    assert.throws(jwtSecret, /JWT_SECRET/);
  } finally {
    process.env.JWT_SECRET = original;
  }
});
test('CSV respects the selected delimiter and escapes quoted/newline fields', () => {
  assert.equal(buildCsvString(['a', 'b'], [['x;y', 'a"b']], ';'), 'a;b\r\n"x;y";"a""b"');
});
test('SQL rejects unsupported dialects, defaults to no DROP and avoids column collisions', () => {
  assert.throws(() => buildSqlDump(['a'], [[1]], {
    dialect: 'mysql'
  }), /PostgreSQL/);
  const sql = buildSqlDump(['a-b', 'a b', 'df_row_id'], [['0123', "O'Reilly", 1]]);
  assert.ok(!sql.includes('DROP TABLE'));
  assert.ok(sql.includes('"a_b_1"'));
  assert.ok(sql.includes('"df_row_id_1"'));
  assert.ok(sql.includes("'O''Reilly'"));
});

test('retired demo identities cannot log in or use existing signed tokens', async t => {
  const retired = { _id: userId, email: 'admin@dataforge.ai', matchPassword: async () => true };
  t.mock.method(User, 'findOne', () => query(retired));
  t.mock.method(User, 'findById', () => query(retired));
  const request = await serve(t);
  assert.equal((await request('/api/auth/login', 'POST', { email: retired.email, password: 'anything' })).status, 401);
  assert.equal((await request('/api/synthesis/jobs', 'GET', undefined, true)).status, 401);
});

test('full benchmark persists matching owned job/report and genuine split provenance', async t => {
  t.mock.method(User, 'findById', () => query({ _id: userId }));
  let jobPayload, reportPayload;
  t.mock.method(SynthesisJob, 'create', async value => {
    jobPayload = value;
    await new SynthesisJob(value).validate();
    return { ...value, _id: resourceId };
  });
  t.mock.method(EvaluationReport, 'create', async value => {
    reportPayload = value;
    await new EvaluationReport(value).validate();
    return { ...value, _id: 'cccccccccccccccccccccccc' };
  });
  const request = await serve(t);
  const response = await request('/api/evaluation/tstr', 'POST', {
    headers: ['color', 'label'],
    realData: Array.from({ length: 40 }, (_, i) => [i % 2 ? 'red' : 'blue', i % 2]),
    targetCol: 'label', taskType: 'classification', rowCount: 40,
  }, true);
  assert.equal(response.status, 200, JSON.stringify(response.body));
  assert.equal(response.body.data.tstrBenchmark.baselineAccuracy, 1);
  assert.equal(jobPayload.createdBy, userId);
  assert.equal(reportPayload.createdBy, userId);
  assert.equal(reportPayload.synthesisJobId, resourceId);
  assert.deepEqual(jobPayload.provenance, reportPayload.provenance);
  assert.equal(reportPayload.provenance.version, 2);
  assert.equal(reportPayload.trainTestSplit, 1 - response.body.data.tstrBenchmark.actualTestFraction);
  assert.equal(response.body.data.job.syntheticData.length, 40);
  assert.equal(response.body.data.fidelity.privacyGuarantee, false);
});

test('repeat a benchmark with matched settings, save a recipe and block incompatible reuse', async t => {
  const reportId='cccccccccccccccccccccccc', recipeId='dddddddddddddddddddddddd';
  const columns=[{name:'x',dataType:'numeric'},{name:'label',dataType:'categorical'}];
  let ds={_id:resourceId,headers:['x','label'],columns,dataMatrix:Array.from({length:60},(_,i)=>[i,i%2?'a':'b'])};
  let reference, latest, recipe;
  t.mock.method(User,'findById',()=>query({_id:userId}));
  t.mock.method(Dataset,'findOne',f=>{assert.equal(f.createdBy,userId);return query(ds);});
  t.mock.method(EvaluationReport,'findOne',f=>{assert.equal(f.createdBy,userId);return query(reference);});
  t.mock.method(ExperimentRecipe,'findOneAndUpdate',(key,update)=>{
    assert.equal(key.createdBy,userId);recipe={...key,...update.$setOnInsert,_id:recipeId};return query(recipe);
  });
  t.mock.method(ExperimentRecipe,'findOne',f=>{assert.equal(f.createdBy,userId);return query(recipe);});
  t.mock.method(SynthesisJob,'create',async ()=>({_id:resourceId}));
  t.mock.method(EvaluationReport,'create',async value=>(latest={...value,_id:reportId}));
  const request=await serve(t), path='/api/evaluation/tstr';
  assert.equal((await request(path,'POST',{datasetId:resourceId,targetCol:'label',taskType:'classification',runs:2,seed:13,rowCount:50},true)).status,200);
  reference=latest;
  const compared=await request(path,'POST',{referenceReportId:reportId,algorithm:'kde',seed:999},true);
  assert.equal(compared.status,200,JSON.stringify(compared.body));
  assert.deepEqual(latest.provenance.seeds,[13,14]);
  assert.equal(latest.referenceReportId,reportId);
  assert.equal((await request('/api/evaluation/recipes','POST',{reportId},true)).status,200);
  const checkPath='/api/evaluation/recipes/'+recipeId+'/check/'+resourceId;
  assert.deepEqual((await request(checkPath,'GET',undefined,true)).body.data.issues,[]);
  assert.equal((await request(path,'POST',{datasetId:resourceId,recipeId},true)).status,200);
  ds={...ds,columns:[columns[1]]};
  assert.deepEqual((await request(checkPath,'GET',undefined,true)).body.data.issues,['Missing column: x']);
  assert.equal((await request(path,'POST',{datasetId:resourceId,recipeId},true)).status,422);
});
test('database write failures return errors instead of ephemeral success IDs', async t => {
  t.mock.method(User, 'findById', () => query({ _id: userId }));
  t.mock.method(SynthesisJob, 'create', async () => { throw new Error('Isolated write failure'); });
  const request = await serve(t);
  const response = await request('/api/synthesis/run', 'POST', { headers: ['x'], data: [[1], [2]], rowCount: 2 }, true);
  assert.equal(response.status, 500);
  assert.equal(response.body.success, false);
  assert.ok(!JSON.stringify(response.body).includes('ephemeral_job'));
});

test('legacy reports remain explicitly unverified', () => {
  assert.equal(reportWithValidity({ tstrBenchmark: { verdict: 'VERIFIED_POSITIVE' } }).scientificValidity, 'LEGACY_UNVERIFIED');
  assert.equal(reportWithValidity({ provenance: { version: 2 } }).scientificValidity, 'EXPLORATORY_HOLDOUT');
});

test('compute aliases share the request rate budget', async t => {
  t.mock.method(User, 'findById', () => query({ _id: userId }));
  const request = await serve(t);
  for (let i = 0; i < 15; i++) {
    assert.equal((await request(i % 2 ? '/api/synthesis/run' : '/api/synthesize', 'POST', { headers: [], data: [] }, true)).status, 400);
  }
  // The helper expects JSON; rate-limit defaults also need an API-compatible JSON response.
  assert.equal((await request('/api/synthesize', 'POST', { headers: [], data: [] }, true)).status, 429);
});

test('anonymous access does not initiate a database connection', async t => {
  let connectionCalls = 0;
  const server = createApp({ connect: async () => { connectionCalls++; return null; } }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/datasets`);
  assert.equal(response.status, 401);
  assert.equal(connectionCalls, 0);
});

test('readiness omits configuration and export metadata requires sign-in', async t => {
  const original = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  t.after(() => { process.env.JWT_SECRET = original; });
  const request = await serve(t);
  const healthRes = await request('/api/health');
  assert.equal(healthRes.status, 503);
  assert.deepEqual(healthRes.body, {status:'unavailable', database:{status:'disconnected'}});
  const metaRes = await request('/api/export');
  assert.equal(metaRes.status, 401);
  const loginRes = await request('/api/auth/login', 'POST', { email: 'a@b.com', password: 'password' });
  assert.equal(loginRes.status, 500);
});
test('stars are owner-scoped and require a boolean', async t => {
  t.mock.method(User, 'findById', () => query({ _id: userId }));
  let observed;
  t.mock.method(SynthesisJob, 'findOneAndUpdate', (filter, change) => {
    observed = { filter, change };
    return query({ _id: resourceId, starred: true });
  });
  const request = await serve(t);
  const url = '/api/synthesis/jobs/' + resourceId;
  assert.equal((await request(url, 'PATCH', { starred: true })).status, 401);
  assert.equal((await request(url, 'PATCH', { starred: 'false' }, true)).status, 400);
  assert.equal((await request(url, 'PATCH', { starred: true }, true)).status, 200);
  assert.deepEqual(observed, { filter: { _id: resourceId, createdBy: userId }, change: { $set: { starred: true } } });
});

test('rotating the password invalidates previously issued session versions', async t => {
  t.mock.method(User, 'findById', () => query({ _id: userId, sessionVersion: 1 }));
  const request = await serve(t);
  assert.equal((await request('/api/auth/me', 'GET', undefined, true)).status, 401);
});

test('single unified account model omits role from registration response', async t => {
  t.mock.method(User, 'findOne', () => query(null));
  t.mock.method(User, 'create', async doc => ({ ...doc, _id: userId, createdAt: new Date() }));
  const request = await serve(t);
  const res = await request('/api/auth/register', 'POST', { name: 'Single User', email: 'single@example.com', password: 'password123', role: 'admin' });
  assert.equal(res.status, 201);
  assert.equal('role' in res.body.user, false);
});

test('export logs and report deletion are owner-scoped, and benchmark rolls back job on report failure', async t => {
  t.mock.method(User, 'findById', () => query({ _id: userId, email: 'single@example.com', name: 'Single User' }));
  let auditQuery;
  t.mock.method(AuditLog, 'find', q => {
    auditQuery = q;
    return { sort() { return this; }, limit() { return this; }, lean: async () => [{ _id: 'log1', action: 'EXPORT_CSV', resourceId: 'out.csv', status: 'SUCCESS', timestamp: new Date() }] };
  });
  let reportDelFilter;
  t.mock.method(EvaluationReport, 'deleteOne', async f => { reportDelFilter = f; return { deletedCount: 1 }; });
  const request = await serve(t);
  const logsRes = await request('/api/export/logs', 'GET', undefined, true);
  assert.equal(logsRes.status, 200);
  assert.equal(auditQuery.user, userId);
  assert.equal(logsRes.body.data[0].status, 'VERIFIED');

  const delRes = await request(`/api/evaluation/reports/${resourceId}`, 'DELETE', undefined, true);
  assert.equal(delRes.status, 200);
  assert.deepEqual(reportDelFilter, { _id: resourceId, createdBy: userId });

  let rolledBack = null;
  t.mock.method(SynthesisJob, 'create', async v => ({ ...v, _id: resourceId }));
  t.mock.method(EvaluationReport, 'create', async () => { throw new Error('Report DB fail'); });
  t.mock.method(SynthesisJob, 'deleteOne', async f => { rolledBack = f; return { deletedCount: 1 }; });
  const failBench = await request('/api/evaluation/tstr', 'POST', {
    headers: ['color', 'label'],
    realData: Array.from({ length: 40 }, (_, i) => [i % 2 ? 'red' : 'blue', i % 2]),
    targetCol: 'label', taskType: 'classification', rowCount: 40,
  }, true);
  assert.equal(failBench.status, 500);
  assert.deepEqual(rolledBack, { _id: resourceId, createdBy: userId });
});

test('profilingService computes empirical IQR bounds and sample dataset import stores targetColumn', async t => {
  const profiled = profileRawData(['x'], [[10], [20], [30], [40], [50]]);
  assert.deepEqual(profiled.columns[0].iqr, { q1: 20, q3: 40, lowerBound: 10, upperBound: 50 });

  t.mock.method(User, 'findById', () => query({ _id: userId }));
  const originalState = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = originalState; });
  let createdDoc;
  t.mock.method(Dataset, 'create', async doc => { createdDoc = doc; return { ...doc, _id: resourceId, createdAt: new Date() }; });
  const request = await serve(t);
  const res = await request('/api/datasets/sample', 'POST', {}, true);
  assert.equal(res.status, 201);
  assert.equal(createdDoc.createdBy, userId);
  assert.equal(createdDoc.targetColumn, 'ChurnRisk');
  assert.equal(res.body.data.rowCount, 280);
});

test('PATCH /api/datasets/:id validates targetColumn header and scopes update to owner', async t => {
  t.mock.method(User, 'findById', () => query({ _id: userId }));
  const originalState = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = originalState; });

  let findFilter;
  const mockDataset = {
    _id: resourceId,
    name: 'Churn',
    headers: ['tenure', 'charges', 'churn'],
    targetColumn: 'churn',
    async save() { return this; },
  };
  t.mock.method(Dataset, 'findOne', async f => { findFilter = f; return mockDataset; });
  const request = await serve(t);

  const okRes = await request(`/api/datasets/${resourceId}`, 'PATCH', { targetColumn: 'charges' }, true);
  assert.equal(okRes.status, 200);
  assert.deepEqual(findFilter, { _id: resourceId, createdBy: userId });
  assert.equal(okRes.body.data.targetColumn, 'charges');

  const badRes = await request(`/api/datasets/${resourceId}`, 'PATCH', { targetColumn: 'missing_col' }, true);
  assert.equal(badRes.status, 400);
});

test('POST /api/evaluation/tstr supports continuous regression targets and multi-seed runs', async t => {
  t.mock.method(User, 'findById', () => query({ _id: userId }));
  t.mock.method(SynthesisJob, 'create', async v => ({ ...v, _id: resourceId }));
  t.mock.method(EvaluationReport, 'create', async v => ({ ...v, _id: resourceId }));
  const request = await serve(t);

  const res = await request('/api/evaluation/tstr', 'POST', {
    headers: ['x', 'y'],
    realData: Array.from({ length: 40 }, (_, i) => [i + 1, (i + 1) * 3]),
    targetCol: 'y',
    taskType: 'regression',
    algorithm: 'copula',
    rowCount: 40,
    runs: 3,
    seed: 10,
  }, true);
  assert.equal(res.status, 200);
  assert.equal(res.body.data.taskType, 'regression');
  assert.equal(res.body.data.runs, 3);
  assert.equal(res.body.data.summaryStats.runsExecuted, 3);
  assert.ok(Number.isFinite(res.body.data.syntheticR2));
});
