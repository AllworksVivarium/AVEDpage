import {presenceKey} from './server-forum-presence.mjs';
export const aliasAvatarToken=id=>presenceKey(id,'intranet-avatar');
export function aliasAvatarReference(id,url){return url.replace(new RegExp('^/api/media/avatar/'+Number(id)+'(?=[?]|$)'),'/api/media/alias-avatar/'+aliasAvatarToken(id));}
export function resolveAliasAvatar(db,token){return db.prepare('SELECT employee_id FROM profiles').all().find(row=>aliasAvatarToken(row.employee_id)===token)?.employee_id;}
