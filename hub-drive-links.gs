// TOA Hub: makes a list of Google Drive folder links for every course.
// HOW TO USE (also written in DRIVE-STEPS.md):
//  1. Upload your UPLOAD-DRIVE folder to Google Drive (drive.google.com > New > Folder upload).
//  2. Go to script.google.com > New project. Delete everything, paste THIS file, press Save.
//  3. Change ROOT_FOLDER_NAME below to the exact name of the folder you uploaded.
//  4. Pick "makeLinks" in the top menu and press Run. Allow access when asked
//     (if you see "Google hasn't verified this app": Advanced > Go to project (unsafe) > Allow. It is your own script).
//  5. If the log says "STOPPED: run again", press Run again. When it says "DONE", open Drive: the file
//     drive-links.csv is inside your folder. Download it and drag it onto drive-sync.bat.
const ROOT_FOLDER_NAME = 'UPLOAD-DRIVE';
const KINDS = ['Notes', 'Assignments', 'Past Questions', 'Solutions', 'Videos', 'YouTube Guides'];

function makeLinks() {
  const started = Date.now();
  const roots = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  if (!roots.hasNext()) throw new Error('Cannot find a Drive folder called "' + ROOT_FOLDER_NAME + '". Check the name at the top of this script.');
  const root = roots.next();
  try { root.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
  catch (e) { Logger.log('WARNING: could not set sharing automatically (' + e + '). In Drive, right-click the folder > Share > General access > Anyone with the link > Viewer.'); }
  // resume: read what is already in drive-links.csv
  const existing = root.getFilesByName('drive-links.csv');
  let file = existing.hasNext() ? existing.next() : null;
  let lines = file ? file.getBlob().getDataAsString().split(/\r?\n/).filter(String) : [];
  if (!lines.length || lines[0].indexOf('programme') !== 0) lines = ['programme,year,semester,course,kind,link'];
  const done = {};
  lines.slice(1).forEach(function (l) { const c = parseLine(l); if (c[0] === '#done') done[c[5]] = true; else done[c[0] + '|' + c[1] + '|' + c[2]] = true; });
  const marker = {};   // semesters finished in this or earlier runs (even if empty)
  let added = 0, stopped = false;

  function save() {
    const text = lines.join('\n');
    if (file) file.setContent(text); else file = root.createFile('drive-links.csv', text, MimeType.CSV);
  }
  function timeUp() { return Date.now() - started > 4.5 * 60 * 1000; }

  const progs = root.getFolders();
  outer:
  while (progs.hasNext()) {
    const prog = progs.next(), pName = prog.getName();
    if (pName === 'Timetables') continue;
    const isFY = /^first ?year$/i.test(pName);
    const units = []; // {year, semFolder}
    if (isFY) {
      const sems = prog.getFolders();
      while (sems.hasNext()) { const s = sems.next(); units.push({ year: 1, sem: s }); }
    } else {
      const years = prog.getFolders();
      while (years.hasNext()) {
        const y = years.next(), ym = /^Year (\d)$/.exec(y.getName());
        if (!ym) continue;
        const sems = y.getFolders();
        while (sems.hasNext()) units.push({ year: +ym[1], sem: sems.next() });
      }
    }
    for (let i = 0; i < units.length; i++) {
      const u = units[i], sm = /^Semester (\d)$/.exec(u.sem.getName());
      if (!sm) continue;
      const key = (isFY ? 'FIRST YEAR' : pName) + '|' + u.year + '|' + sm[1];
      if (done[key]) continue;
      if (timeUp()) { stopped = true; break outer; }
      const courses = u.sem.getFolders();
      while (courses.hasNext()) {
        const c = courses.next(), cName = c.getName();
        if (cName === 'Timetables') continue;
        const kinds = c.getFolders();
        while (kinds.hasNext()) {
          const k = kinds.next(), kName = k.getName();
          if (KINDS.indexOf(kName) < 0) continue;
          if (!hasRealFiles(k, kName)) continue;
          lines.push([isFY ? 'FIRST YEAR' : pName, u.year, sm[1], cName, kName, k.getUrl()].map(q).join(','));
          added++;
        }
      }
      // remember this semester is finished even if it had no rows
      lines.push(['#done', '', '', '', '', key].map(q).join(','));
      done[key] = true;
      save();
    }
  }
  save();
  const rows = lines.filter(function (l) { return l.indexOf('"#done"') !== 0 && l.indexOf('#done') !== 0; }).length - 1;
  Logger.log(stopped ? 'STOPPED: run it again (it carries on where it stopped). Folder links found so far: ' + rows
                     : 'DONE. Folder links found: ' + rows + '. Open Drive > ' + ROOT_FOLDER_NAME + ' > drive-links.csv and download it.');
}
// a folder counts when it holds real files or sub-folders (a Videos folder with only links.txt does not count: those videos are YouTube cards on the site)
function hasRealFiles(folder, kind) {
  const it = folder.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    if (kind === 'Videos' && f.getName().toLowerCase() === 'links.txt') continue;
    return true;
  }
  return folder.getFolders().hasNext();
}
function q(v) { return '"' + String(v).replace(/"/g, '""') + '"'; }
function parseLine(l) {
  const out = []; let f = '', inq = false;
  for (let i = 0; i < l.length; i++) {
    const c = l[i];
    if (inq) { if (c === '"') { if (l[i + 1] === '"') { f += '"'; i++; } else inq = false; } else f += c; }
    else if (c === '"') inq = true; else if (c === ',') { out.push(f); f = ''; } else f += c;
  }
  out.push(f); return out;
}
