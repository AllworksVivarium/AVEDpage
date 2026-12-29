import {storedAvatar,robotAvatar} from './server-default-avatar.mjs';
import {aliasAvatarReference} from './server-avatar-alias.mjs';
const statements=new WeakMap();
function query(db){let q=statements.get(db);if(!q){const preset=db.prepare('PRAGMA table_info(profiles)').all().some(c=>c.name==='avatar_preset');q={profile:db.prepare('SELECT avatar_url,'+(preset?'avatar_preset':"'' AS avatar_preset")+' FROM profiles WHERE employee_id=?')};statements.set(db,q);}return q;}
export function identityAvatar(db,id,mode='anonymous',size=64){
 if(!id)return '';const q=query(db);
 if(mode==='real'){
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='personnel_space_images'").get())return '';
  const hasVisibility=db.prepare('PRAGMA table_info(employees)').all().some(c=>c.name==='profile_visible');
  if(hasVisibility&&!db.prepare('SELECT profile_visible FROM employees WHERE id=?').get(id)?.profile_visible)return '';
  const image=db.prepare("SELECT version FROM personnel_space_images WHERE employee_id=? AND slot='portrait'").get(id);return image?'/api/personnel-spaces/'+Number(id)+'/images/portrait?v='+image.version:'';
 }
 const p=q.profile.get(id);if(!p?.avatar_url&&!p?.avatar_preset&&db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='company_robots'").get()&&db.prepare('SELECT 1 FROM company_robots WHERE employee_id=?').get(id))return robotAvatar(id);return aliasAvatarReference(id,storedAvatar(id,p?.avatar_url,p?.avatar_preset,size));
}
