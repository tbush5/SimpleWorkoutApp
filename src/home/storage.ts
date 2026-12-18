import { File, Paths } from 'expo-file-system';

const current = () => new File(Paths.document, 'dashboard-v1.json');

export function readDashboard() {
  const file = current();
  return file.exists ? file.textSync() : null;
}

export function writeDashboard(data: string) {
  const pending = new File(Paths.document, 'dashboard-v1.pending.json');
  pending.writeSync(data);
  pending.moveSync(current(), { overwrite: true });
}
