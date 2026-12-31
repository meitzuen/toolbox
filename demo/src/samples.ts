/** Made-up sample input so a tool opens mid-use. One entry per textarea, in page order. */
const order = '{"id":1042,"status":"passed","suite":{"name":"checkout","tests":128,"flaky":["cart_total","coupon_expiry"]},"retries":null}';
export const SAMPLES: Record<string, string[]> = {
  jwt: ['eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMDI0IiwibmFtZSI6IkRlbW8gVXNlciIsInJvbGUiOiJxYSIsImlhdCI6MTc5ODcwMDAwMCwiZXhwIjoxODMwMjM2MDAwfQ.171arJ-6zzKq1fkQCGunDIqpfPRMsYPgtXgNuat6wpA'],
  json: [order],
  'json-extractor': ['[\n  {"id": 1, "suite": "checkout", "status": "passed"},\n  {"id": 2, "suite": "login", "status": "failed"},\n  {"id": 3, "suite": "search", "status": "passed"}\n]'],
  'json-diff': ['{\n  "env": "staging",\n  "retries": 2,\n  "browser": "chromium"\n}', '{\n  "env": "production",\n  "retries": 3,\n  "browser": "chromium",\n  "headless": true\n}'],
  'json-convert': [order],
  'json-types': [order],
};

export function fill(root: HTMLElement, id: string) {
  const areas = root.querySelectorAll('textarea');
  const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
  SAMPLES[id]?.forEach((text, i) => {
    if (!areas[i] || areas[i].value) return;
    set.call(areas[i], text);
    areas[i].dispatchEvent(new Event('input', { bubbles: true }));
  });
}
