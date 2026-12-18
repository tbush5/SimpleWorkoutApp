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

test('calendar supports multiple exercises and weekly repeats', () => {
  const { addScheduledExercise, exercisesOnDate, dateKey, weekCells, parseExerciseSchedule } = load('home/exerciseSchedule');
  const monday = new Date(2026, 11, 21, 12);
  const nextMonday = new Date(2026, 11, 28, 12);
  let entries = addScheduledExercise([], monday, 'Bench Press', true);
  entries = addScheduledExercise(entries, monday, 'Push-ups', false);
  assert.equal(exercisesOnDate(entries, monday).length, 2);
  assert.deepEqual(exercisesOnDate(entries, nextMonday).map(x => x.name), ['Bench Press']);
  assert.equal(exercisesOnDate(entries, new Date(2026, 11, 22)).length, 0);
  assert.deepEqual(parseExerciseSchedule(JSON.stringify(entries)), entries);
  assert.equal(weekCells(monday)[0].getDay(), 0);
  assert.equal(dateKey(monday), '2026-12-21');
});

test('custom intervals repeat on calendar days across month boundaries', () => {
  const { addScheduledExercise, exercisesOnDate, isRepeatDate, parseExerciseSchedule } = load('home/exerciseSchedule');
  const start = new Date(2026, 11, 30, 12);
  const entries = addScheduledExercise([], start, 'Leg Day', false, 'legs', 3);
  assert.equal(exercisesOnDate(entries, new Date(2026, 11, 29, 12)).length, 0);
  assert.equal(exercisesOnDate(entries, start).length, 1);
  assert.equal(exercisesOnDate(entries, new Date(2027, 0, 2, 12)).length, 1);
  assert.equal(exercisesOnDate(entries, new Date(2027, 0, 3, 12)).length, 0);
  assert.equal(isRepeatDate('2026-03-07', '2026-03-10', 3), true);
  assert.equal(parseExerciseSchedule(JSON.stringify(entries))[0].workoutId, 'legs');
});
test('editing updates one plan in place and preserves exercise details', () => {
  const { editExercise } = load('workouts/model');
  const examples = require('./fixtures/workout-examples.json');
  let data = JSON.stringify(examples);
  const repo = repository({ readWorkouts: () => data, writeWorkouts: value => { data = value; } });
  for (const plan of examples) {
    const drafts = plan.exercises.map(editExercise);
    assert(drafts.every(validExercise));
    const exercises = drafts.map(savedExercise);
    assert.deepEqual(exercises.map(describeExercise), plan.exercises.map(describeExercise));
    repo.saveWorkout(plan.name + ' updated', exercises, plan.id);
  }
  const saved = repo.loadWorkouts();
  assert.deepEqual(saved.map(item => item.id), examples.map(item => item.id));
  assert.deepEqual(saved.map(item => item.name), examples.map(item => item.name + ' updated'));
  assert.throws(() => repo.saveWorkout('Missing', [press], 'missing'), /no longer exists/);
});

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
  assert.throws(() => repository({}).saveWorkout(' ', [press]), /names/);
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
  repository(storage).saveWorkout(' Upper ', rows.map(savedExercise));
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
    assert.throws(() => repo.saveWorkout('Test', [savedExercise(press)]));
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
  repo.saveWorkout('Day 1', [savedExercise(press)]);
  localStorage.setItem = () => {
    throw Error('Quota');
  };
  assert.throws(() => repo.saveWorkout('Day 2', [savedExercise(press)]), /Quota/);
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
  repo.saveWorkout('First', exercises);
  repo.saveWorkout('Second', exercises);
  fail = true;
  assert.throws(() => repo.saveWorkout('Third', exercises), /Interrupted/);
  assert.deepEqual(
    repo.loadWorkouts().map((r) => r.name),
    ['Second', 'First'],
  );
  fail = false;
  repo.saveWorkout('Third', exercises);
  assert.deepEqual(
    repo.loadWorkouts().map((r) => r.name),
    ['Third', 'Second', 'First'],
  );
});
