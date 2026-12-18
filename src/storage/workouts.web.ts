const key = 'block-it.workouts.v1';

export function readWorkouts() {
  return localStorage.getItem(key) ?? '[]';
}

export function writeWorkouts(data: string) {
  localStorage.setItem(key, data);
}
