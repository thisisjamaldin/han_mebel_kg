import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { postUrl, fingerprint } from './logic.js';

const profile = new URL('./.local/instagram/', import.meta.url).pathname;
let context, page, busy = false;
export async function exclusive(fn) {
  if (busy) throw new Error('Instagram is busy. Try again shortly.');
  busy = true;
  try { return await fn(); } finally { busy = false; }
}
export async function openBrowser() {
  if (context) return page;
  await mkdir(profile, {recursive:true, mode:0o700});
  context = await chromium.launchPersistentContext(profile, {headless:false, viewport:{width:1280,height:850}});
  context.on('close',()=>{context=null;page=null;});
  page = context.pages()[0] || await context.newPage();
  await page.goto('https://www.instagram.com/',{waitUntil:'domcontentloaded'});
  return page;
}
async function ready() {
  const p = await openBrowser();
  if (/\/challenge|\/checkpoint|\/accounts\/login/.test(p.url()) ||
      await p.locator('input[name="password"]').isVisible())
    throw new Error('Instagram requires sign-in or verification. Complete it in the open browser.');
  return p;
}
export async function login(username,password) {
  const p = await openBrowser();
  await p.goto('https://www.instagram.com/accounts/login/',{waitUntil:'domcontentloaded'});
  await p.locator('input[name="username"]').fill(username);
  await p.locator('input[name="password"]').fill(password);
  await p.getByRole('button',{name:'Log in',exact:true}).click();
  await p.waitForTimeout(2000);
  if (/challenge|checkpoint|accounts\/login/.test(p.url()) || await p.locator('input[name="password"]').isVisible())
    throw new Error('Complete any sign-in or verification in the open Instagram browser.');
  return 'Sign-in submitted. Check the Instagram browser for any prompts.';
}
async function clickNamed(p, names) {
  for (const name of names) {
    const loc = p.getByRole('button',{name,exact:true});
    if (await loc.count() === 1 && await loc.isVisible()) { await loc.click(); return; }
    const svg = p.locator('svg[aria-label="' + name + '"]');
    if (await svg.count() === 1 && await svg.isVisible()) { await svg.click(); return; }
  }
  throw new Error('Instagram UI changed or a dialog is open. Check the Instagram browser.');
}
async function captionBox(p) {
  const box = p.locator('textarea[aria-label="Write a caption..."], textarea[placeholder="Write a caption..."], [contenteditable="true"][aria-label="Write a caption..."], [contenteditable="true"][role="textbox"]');
  await box.first().waitFor({state:'visible',timeout:12000});
  return box.first();
}
export async function publish(path,caption) {
  const p = await ready();
  await p.goto('https://www.instagram.com/',{waitUntil:'domcontentloaded'});
  await clickNamed(p,['Create','New post']);
  const file = p.locator('input[type="file"]').first();
  await file.waitFor({state:'attached',timeout:12000});
  await file.setInputFiles(path);
  // Instagram may show one or two Next screens.
  for (let i=0;i<3;i++) {
    const next = p.getByRole('button',{name:'Next',exact:true});
    if (await next.count() !== 1) break;
    await next.click();
    await p.waitForTimeout(1200);
  }
  const box = await captionBox(p);
  await box.fill(caption);
  await p.getByRole('button',{name:'Share',exact:true}).click();
  await p.getByText('Your post has been shared.',{exact:false}).waitFor({state:'visible',timeout:90000});
  return 'Instagram confirmed the post was shared.';
}
export async function editPost(url,caption) {
  const p = await ready();
  await p.goto(postUrl(url),{waitUntil:'domcontentloaded'});
  await clickNamed(p,['More options','Options']);
  await p.getByText('Edit',{exact:true}).click();
  const box = await captionBox(p);
  await box.fill(caption);
  await p.getByRole('button',{name:'Done',exact:true}).click();
  return 'Edit submitted. Verify the caption in Instagram.';
}
export async function inbox() {
  const p = await ready();
  await p.goto('https://www.instagram.com/direct/inbox/',{waitUntil:'domcontentloaded'});
  await p.locator('a[href*="/direct/t/"]').first().waitFor({state:'visible',timeout:15000});
  return await p.locator('a[href*="/direct/t/"]').evaluateAll(els=>els.map(e=>({url:e.href,name:e.innerText.trim().slice(0,250),unread:!!e.querySelector('[aria-label*="Unread"], [aria-label*="unread"]') || /unread/i.test(e.getAttribute('aria-label') || '')})).filter(e=>e.name).slice(0,30));
}
function threadUrl(url) {
  const u = new URL(url);
  if (u.origin !== 'https://www.instagram.com' || !/^\/direct\/t\/\d+\/?$/.test(u.pathname)) throw new Error('Invalid thread URL.');
  return u.href;
}
export async function readThread(url) {
  const p = await ready();
  await p.goto(threadUrl(url),{waitUntil:'domcontentloaded'});
  await p.locator('textarea, [contenteditable="true"][role="textbox"]').first().waitFor({state:'visible',timeout:15000});
  // Only visible text bubbles inside the conversation pane are returned.
  return await p.locator('main div[dir="auto"], [role="main"] div[dir="auto"]').evaluateAll(els=>els
    .filter(e=>e.getBoundingClientRect().width && !e.querySelector('div[dir="auto"]'))
    .map(e=>e.innerText.trim()).filter(Boolean).slice(-60));
}
export async function sendMessage(url,message) {
  const p = await ready();
  await p.goto(threadUrl(url),{waitUntil:'domcontentloaded'});
  const box = p.locator('textarea[placeholder="Message..."], textarea[placeholder="Write a message..."], [contenteditable="true"][role="textbox"]');
  await box.first().waitFor({state:'visible',timeout:15000});
  await box.first().fill(message);
  const send = p.getByRole('button',{name:'Send',exact:true});
  if (await send.count() === 1) await send.click(); else await box.first().press('Enter');
  return 'Message submitted. Verify in the conversation.';
}
export { fingerprint };
