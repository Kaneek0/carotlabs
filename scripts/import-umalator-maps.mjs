import fs from 'node:fs/promises';
import { chromium } from 'playwright';
const revision = 'b6d960efaf4119f968c3bd0ebd987bb5654f6c3c';
const raw = 'https://raw.githubusercontent.com/alpha123/uma-tools/' + revision + '/';
const publicRoot = 'https://alpha123.github.io/uma-tools/umalator-global/';
const racePath = 'src/data/umalatorGlobalRace.json';
const freeRacePath = 'src/data/umalatorFreeCourses.json';
const mapsDir = 'public/vendor/umalator/maps';
async function getJson(name) {
  const response = await fetch(raw + 'umalator-global/' + name);
  if (!response.ok) throw new Error(name + ': ' + response.status);
  return response.json();
}
const index = JSON.parse(await fs.readFile(racePath, 'utf8'));
if (index.revision !== revision) throw new Error('Worker revision mismatch');
const [meta, names, effects] = await Promise.all(['skill_meta.json','skillnames.json','skill_data.json'].map(getJson));
const catalog = Object.fromEntries(Object.entries(meta).flatMap(([id, record]) => {
  const localized = names[id];
  const name = localized?.find((value) => typeof value === 'string' && value.trim());
  if (!effects[id]?.alternatives?.length || !name) return [];
  return [[id,[String(record.groupId),name,effects[id].rarity,record.baseCost ?? null,record.iconId]]];
}));
const courseData = await getJson('course_data.json');
await fs.mkdir(mapsDir, { recursive: true });
const browser = await chromium.launch(process.platform === 'win32' ? { channel: 'msedge' } : {});
try {
  const page = await browser.newPage();
  // Render the version corresponding to the bundled solver, not the latest live JavaScript.
  await page.route(publicRoot + 'bundle.js', async (route) => {
    const response = await fetch(raw + 'umalator-global/bundle.js');
    if (!response.ok) throw new Error('Unable to load the pinned bundle');
    await route.fulfill({ contentType: 'text/javascript', body: await response.text() });
  });
  await page.goto(publicRoot);
  await page.locator('.trackSelect select').first().waitFor();
  const trackPicker = page.locator('.trackSelect select').first();
  const coursePicker = page.locator('.trackSelect select').nth(1);
  const readOptions = (picker) => picker.locator('option').evaluateAll(
    (options) => options.map((opt) => ({ id: opt.value, label: opt.textContent.replace(/\u200b/g, '').trim() }))
  );
  const mapList = [];
  for (const track of await readOptions(trackPicker)) {
    await trackPicker.selectOption(track.id);
    for (const option of await readOptions(coursePicker)) {
      const course = courseData[option.id];
      if (!course || Number(track.id) !== course.raceTrackId) throw new Error('Unexpected track layout: ' + option.id);
      mapList.push({ id: option.id, track: track.label, label: option.label, course });
    }
  }
  const selectableIds = new Set(mapList.map(({ id }) => id));
  if (!mapList.length || selectableIds.size !== mapList.length) throw new Error('Invalid selectable courses');
  // The table also contains internal or unavailable courses not exposed by Global.
  const unlisted = Object.keys(courseData).filter((id) => !selectableIds.has(id));
  console.log(mapList.length + ' selectable Global layouts; unlisted: ' + unlisted.join(', '));
  const rendered = {};
  for (const { id, course } of mapList) {
    if (index.maps?.[id] && await fs.access(mapsDir + '/' + id + '.svg').then(() => true, () => false)) {
      rendered[id] = index.maps[id];
      continue;
    }
    await page.locator('.trackSelect select').first().selectOption(String(course.raceTrackId));
    await page.locator('.trackSelect select').nth(1).selectOption(id);
    const svg = await page.locator('.racetrackView[data-courseid="' + id + '"] > svg').first().evaluate((element) => {
      const allowed = new Set(['svg','g','rect','polygon','polyline','line','text','tspan','path','circle']);
      const attrs = new Set(['x','y','x1','x2','y1','y2','width','height','viewBox','preserveAspectRatio','points','d','cx','cy','r','rx','ry','fill','stroke','stroke-width','font-size','font-weight','font-family','text-anchor','dominant-baseline','dx','dy','opacity','class']);
      const copy = (input) => {
        if (!allowed.has(input.localName) || input.classList.contains('mouseoverLine') || input.classList.contains('mouseoverText')) return null;
        const node = document.createElementNS('http://www.w3.org/2000/svg', input.localName);
        for (const { name, value } of input.attributes) {
          if (attrs.has(name) && !/url\s*\(|javascript:/i.test(value)) node.setAttribute(name,value);
        }
        for (const child of input.childNodes) {
          if (child.nodeType === Node.TEXT_NODE) node.appendChild(document.createTextNode(child.textContent));
          else if (child.nodeType === Node.ELEMENT_NODE) { const part = copy(child); if (part) node.appendChild(part); }
        }
        if (input.localName === 'text') {
          const css = getComputedStyle(input);
          for (const prop of ['font-family','font-size','font-weight','text-anchor','dominant-baseline','paint-order','stroke','stroke-width']) {
            const value = css.getPropertyValue(prop);
            if (value && !/url\s*\(/i.test(value)) node.style.setProperty(prop,value);
          }
        }
        return node;
      };
      const clean = copy(element);
      clean.removeAttribute('x');clean.removeAttribute('y');
      const width = Number(element.getAttribute('width')), height = Number(element.getAttribute('height'));
      clean.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      return { svg: new XMLSerializer().serializeToString(clean), width,height, texts:[...clean.querySelectorAll('text')].map(x=>x.textContent) };
    });
    if (!svg.width || !svg.height || !svg.texts.includes('24')) throw new Error('Unexpected chart for course ' + id);
    await fs.writeFile(mapsDir + '/' + id + '.svg', svg.svg + '\n', 'utf8');
    rendered[id] = [svg.width,svg.height];
  }
  const existingCourses = new Set(Object.values(index.courses).flat().map(({ id }) => id));
  const freeCourses = mapList.map(({ id, track, label, course }) => ({
    id, track, label, ...(existingCourses.has(id) ? {} : { course }),
  }));
  await fs.writeFile(freeRacePath, JSON.stringify({ revision, layouts: freeCourses }) + '\n', 'utf8');
  await fs.writeFile(racePath, JSON.stringify({ ...index, skills:catalog, maps:rendered }) + '\n', 'utf8');
  console.log(Object.keys(rendered).length + ' original maps; ' + Object.keys(catalog).length + ' supported skills');
  console.log(Object.entries(catalog).filter(([,s])=>['Professor of Curvature','Corner Connoisseur','Triumphant Pulse'].includes(s[1])));
} finally { await browser.close(); }
