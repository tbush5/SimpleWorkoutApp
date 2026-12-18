const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { compileFunction } = require('node:vm');
const ts = require('typescript');

// Run the app's TypeScript with in-memory platform adapters, without touching user data.
function load(source, imports = {}, globals = {}) {
  const filename = join(__dirname, '..', 'src', source + '.ts');
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  compileFunction(outputText, ['exports', 'require', ...Object.keys(globals)], { filename })(
    exports,
    (name) => imports[name],
    ...Object.values(globals),
  );
  return exports;
}

const { emptyExercise, validExercise, savedExercise, toggleSplit, describeExercise, hasExerciseData } =
  load('workouts/model');
const { moveExercise } = load('components/useExerciseOrder', { react: {}, 'react-native': {} });
const repository = (storage) => load('storage/workoutRepository', { './workouts': storage });
const press = { ...emptyExercise(1), name: 'Press' };

test('discard checks ignore blank cards but protect partial and hidden entries', () => {
  const blank = { ...emptyExercise(1), name: '  ', collapsed: true, mode: 'cardio' };
  assert.equal(hasExerciseData(blank), false);
  assert.equal(hasExerciseData({ ...blank, extras: { dropSet: { weights: [''], reps: [''] } } }), false);
  for (const data of [
    { name: 'Press' }, { sets: '2' }, { reps: '8' }, { weight: 'BW:' }, { minutes: '5' },
    { setWeights: ['', '30'] }, { extras: { superset: { enabled: false, weights: [], reps: ['6'] } } },
  ]) assert(hasExerciseData({ ...blank, ...data }));
});

test('only names are mandatory and a name-only exercise has no fabricated details', () => {
  assert(!validExercise(emptyExercise(0)));
  assert(validExercise(press));
  assert.equal(describeExercise(savedExercise(press)), '');
  assert.throws(() => repository({}).addWorkout(' ', [press]), /names/);
});

test('cardio omits hidden strength data and draft state', () => {
  const row = { ...press, mode: 'cardio', weight: 'BW:45', split: true, collapsed: true };
  assert(validExercise(row));
  const saved = savedExercise({ ...row, minutes: '25', miles: '2.5' });
  assert.equal(describeExercise(saved), 'Cardio · 25 min · 2.5 mi');
  for (const key of ['weight', 'draftId', 'collapsed', 'split']) assert(!(key in saved));
});

test('split sets preserve body weight, separate reps, and removed technique indexes', () => {
  const row = {
    ...press,
    sets: '3',
    reps: '8',
    weight: 'BW:60',
    supersetName: 'Curl',
    extras: {
      dropSet: { enabled: true, weights: ['30'], reps: ['5'], hidden: { 1: true } },
      superset: { enabled: true, weights: ['BW:10'], reps: ['7'] },
    },
  };
  Object.assign(row, toggleSplit(row));
  row.setReps[1] = '6';
  row.setWeights[1] = '45';
  const saved = savedExercise(row);
  assert.deepEqual(saved.setWeights, ['BW', '45', 'BW']);
  assert.deepEqual(saved.setReps, ['8', '6', '8']);
  assert.deepEqual(saved.dropSet, ['30', null, '30']);
  assert.deepEqual(saved.dropSetReps, ['5', null, '5']);
  assert.deepEqual(saved.superset, ['BW', 'BW', 'BW']);
  assert(!JSON.stringify(saved).includes('BW:'));
  assert.match(describeExercise(saved), /Super Set · Curl · 7 reps · Body Weight/);
});

test('test fixtures load in order and new workouts retain exercise order', () => {
  const examples = require('./fixtures/workout-examples.json');
  let data = JSON.stringify(examples);
  const storage = {
    readWorkouts: () => data,
    writeWorkouts: (value) => {
      data = value;
    },
  };
  const rows = moveExercise([press, { ...press, name: 'Fly', draftId: 2 }], 1, 0);
  repository(storage).addWorkout(' Upper ', rows.map(savedExercise));
  const [latest, ...original] = repository(storage).loadWorkouts();
  assert.equal(latest.name, 'Upper');
  assert.deepEqual(
    latest.exercises.map((item) => item.name),
    ['Fly', 'Press'],
  );
  assert.deepEqual(original, examples);
  assert.deepEqual(original.map(row => row.name), ['Chest', 'Back', 'Legs', 'Cardio']);
});

test('invalid JSON or an unknown format is never silently overwritten', () => {
  for (const invalid of ['{', '{}', '[{"id":"1","name":"test","exercises":[null]}]']) {
    let writes = 0;
    const repo = repository({ readWorkouts: () => invalid, writeWorkouts: () => writes++ });
    assert.throws(() => repo.addWorkout('Test', [savedExercise(press)]));
    assert.equal(writes, 0);
  }
});

test('web storage round trips and reports quota failures', () => {
  const data = new Map();
  const localStorage = {
    getItem: (key) => data.get(key),
    setItem: (key, value) => data.set(key, value),
  };
  const storage = load('storage/workouts.web', {}, { localStorage });
  const repo = repository(storage);
  assert.deepEqual(repo.loadWorkouts(), []);
  repo.addWorkout('Day 1', [savedExercise(press)]);
  localStorage.setItem = () => {
    throw Error('Quota');
  };
  assert.throws(() => repo.addWorkout('Day 2', [savedExercise(press)]), /Quota/);
  assert.equal(repo.loadWorkouts()[0].name, 'Day 1');
});

test('interrupted native replacement recovers the previous file and permits retry', () => {
  const files = new Map();
  let fail = false;
  class File {
    constructor(dir, name) {
      this.name = name;
    }
    get exists() {
      return files.has(this.name);
    }
    textSync() {
      return files.get(this.name);
    }
    writeSync(data) {
      files.set(this.name, data);
    }
    moveSync(target, options) {
      if (fail && this.name.includes('pending')) throw Error('Interrupted');
      assert(!target.exists || options?.overwrite);
      files.set(target.name, this.textSync());
      files.delete(this.name);
      this.name = target.name;
    }
  }
  const storage = load('storage/workouts', {
    'expo-file-system': { File, Paths: { document: 'test' } },
  });
  const repo = repository(storage);
  assert.deepEqual(repo.loadWorkouts(), []);
  const exercises = [savedExercise(press)];
  repo.addWorkout('First', exercises);
  repo.addWorkout('Second', exercises);
  fail = true;
  assert.throws(() => repo.addWorkout('Third', exercises), /Interrupted/);
  assert.deepEqual(
    repo.loadWorkouts().map((r) => r.name),
    ['Second', 'First'],
  );
  fail = false;
  repo.addWorkout('Third', exercises);
  assert.deepEqual(
    repo.loadWorkouts().map((r) => r.name),
    ['Third', 'Second', 'First'],
  );
});
