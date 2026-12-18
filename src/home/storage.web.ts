const key = 'block-it.dashboard.v1';

export function readDashboard() {
  return localStorage.getItem(key);
}

export function writeDashboard(data: string) {
  localStorage.setItem(key, data);
}
