import fs from 'node:fs/promises';
const index = JSON.parse(await fs.readFile('src/data/umalatorGlobalRace.json', 'utf8'));
const raw = 'https://raw.githubusercontent.com/alpha123/uma-tools/' + index.revision + '/icons/skill/';
const dir = 'public/vendor/umalator/skill-icons';
await fs.mkdir(dir, { recursive: true });
const ids = [...new Set(Object.values(index.skills).map((skill) => skill[4]))].filter((id) => /^\d{5,8}$/.test(id)).sort();
const png = Buffer.from('89504e470d0a1a0a', 'hex');
for (let i = 0; i < ids.length; i += 8) {
  await Promise.all(ids.slice(i,i+8).map(async (id) => {
    const name = 'utx_ico_skill_' + id + '.png';
    const response = await fetch(raw + name, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(name + ': ' + response.status);
    const file = Buffer.from(await response.arrayBuffer());
    if (!file.subarray(0,8).equals(png)) throw new Error('Invalid PNG: ' + name);
    await fs.writeFile(dir + '/' + name, file);
  }));
}
console.log(ids.length + ' original game PNGs verified.');
