import {randomInt} from 'node:crypto';
export function installEmployeeIdentityCodes(db){
 db.exec('CREATE TABLE IF NOT EXISTS employee_identity_codes(employee_id INTEGER PRIMARY KEY REFERENCES employees(id) ON DELETE CASCADE,code TEXT NOT NULL UNIQUE CHECK(length(code)=4))');
 const get=db.prepare('SELECT code FROM employee_identity_codes WHERE employee_id=?'),used=db.prepare('SELECT 1 FROM employee_identity_codes WHERE code=?'),insert=db.prepare('INSERT OR IGNORE INTO employee_identity_codes(employee_id,code) VALUES(?,?)');
 return id=>{const current=get.get(id);if(current)return current.code;let preferred='';if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='bar_contact_handles'").get())preferred=db.prepare("SELECT token FROM bar_contact_handles WHERE employee_id=? AND mode='real'").get(id)?.token.slice(0,4).toUpperCase()||'';
  for(let attempt=0;attempt<256;attempt++){const code=attempt===0&&/^[A-F0-9]{4}$/.test(preferred)?preferred:randomInt(65536).toString(16).padStart(4,'0').toUpperCase();if(used.get(code))continue;insert.run(id,code);const result=get.get(id);if(result)return result.code;}throw Error('身份识别码暂时无法分配。');
 };
}
