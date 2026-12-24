// 쪽을 그림으로 찍을 때 쓰는 브라우저. 화면 없이 열고, 끝나면 닫고 임시 폴더를 지운다. news_front.mjs 와 og_pages.mjs 가 함께 쓴다
//   Edge 나 Chrome 이 다른 곳에 있으면 환경 변수 BROWSER 에 실행 파일 위치를 적는다
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

const WAIT_MS = 15000; // 쪽이 열리기를 기다리는 시간
// 윈도우는 프로그램 폴더에서, 리눅스는 PATH 에서 찾는다. 맥은 BROWSER 에 적는다
const { env } = process, APPS = ['Microsoft/Edge/Application/msedge.exe', 'Google/Chrome/Application/chrome.exe'], COMMANDS = ['google-chrome', 'chromium', 'microsoft-edge'];
const PLACES = [
  ...[env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA].filter(Boolean).flatMap((dir) => APPS.map((app) => join(dir, app))),
  ...(env.PATH ?? '').split(delimiter).filter(Boolean).flatMap((dir) => COMMANDS.map((name) => join(dir, name))),
];
export const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const until = async (ask, what) => { for (const end = Date.now() + WAIT_MS; Date.now() < end; await sleep(150)) { const got = await ask().catch(() => null); if (got) return got; } throw new Error(`${what} 열리지 않아요. 사이트를 띄웠는지 확인해 주세요`); };

/** 브라우저를 열고 work 에 넘긴다: open(주소, 다 그려졌는지 보는 식, 더할 스타일), run(식), shoot(찍을 때의 설정) → 그림 */
export const withBrowser = async ({ width, height }, work) => {
  const browser = env.BROWSER ?? PLACES.find((p) => existsSync(p)); if (!browser || !existsSync(browser)) { console.error('Edge 나 Chrome 을 찾지 못했어요. 환경 변수 BROWSER 에 실행 파일 위치를 적어 주세요'); process.exit(1); }
  const profile = mkdtempSync(join(tmpdir(), 'shot-')), app = spawn(browser, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    const port = await until(async () => readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0], '브라우저가');
    const tab = await until(async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'), '브라우저가');
    const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
    let id = 0; const waiting = {}; ws.onmessage = (e) => { const m = JSON.parse(e.data); waiting[m.id]?.(m.result); delete waiting[m.id]; };
    const call = (method, params = {}) => new Promise((r) => { waiting[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => (await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }))?.result?.value;
    const open = async (url, ready, css) => {
      await call('Page.navigate', { url: 'about:blank' }); await call('Page.navigate', { url });
      await until(() => run(`location.href !== 'about:blank' && document.readyState === 'complete' && document.fonts.status === 'loaded' && Boolean(${ready})`), `${url} 이`);
      await run(`{ const s = document.createElement('style'); s.textContent = ${JSON.stringify(css)}; document.head.append(s); }`);
    };
    const shoot = async (options) => Buffer.from((await call('Page.captureScreenshot', options)).data, 'base64');
    await call('Page.enable'); await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); await call('Emulation.setScrollbarsHidden', { hidden: true });
    await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    await work({ open, run, shoot });
  } catch (e) { console.error(e.message); process.exitCode = 1; } finally {
    const gone = new Promise((r) => { app.once('exit', r); }); app.kill(); await gone; await sleep(300); rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
};
