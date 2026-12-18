import { File, Paths } from 'expo-file-system';

const current = () => new File(Paths.document, 'workouts-v1.json');
const backup = () => new File(Paths.document, 'workouts-v1.previous.json');

export function readWorkouts() {
  const file = current();
  if (file.exists) return file.textSync();
  // An interrupted replacement can leave only the previous snapshot.
  const previous = backup();
  return previous.exists ? previous.textSync() : '[]';
}

export function writeWorkouts(data: string) {
  const staged = new File(Paths.document, 'workouts-v1.pending.json');
  staged.writeSync(data);
  if (staged.textSync() !== data) throw new Error('Incomplete workout write');
  // Expo changes a File's URI when it moves, so use fresh handles for each path.
  const file = current();
  if (file.exists) file.moveSync(backup(), { overwrite: true });
  staged.moveSync(current());
}
