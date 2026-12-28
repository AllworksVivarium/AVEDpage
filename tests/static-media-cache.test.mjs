import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {installStatic} from '../server-static.mjs';
test('ordinary media caches one day in production, immutable revisions one year, and development still revalidates',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'aved-static-cache-')),old=process.env.NODE_ENV;
 t.after(async()=>{if(old===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=old;await rm(dir,{recursive:true,force:true});});
 for(const file of ['image.png','image.123456abcdef.png','page.html'])await writeFile(join(dir,file),'test');
 const serve=installStatic({publicDir:dir,design:{revision:()=>0,render:(_file,data)=>data}});
 const head=async(file,headers={})=>{const response={writeHead(status,values){this.status=status;this.headers=values;},end(){}};await serve({method:'HEAD',headers},response,file);return response;};
 process.env.NODE_ENV='production';const media=await head('image.png');assert.equal(media.headers['Cache-Control'],'public, max-age=86400, stale-while-revalidate=604800');
 assert.equal((await head('image.png',{'if-none-match':media.headers.ETag})).status,304);
 assert.equal((await head('image.123456abcdef.png')).headers['Cache-Control'],'public, max-age=31536000, immutable');
 assert.equal((await head('page.html')).headers['Cache-Control'],'no-cache');
 process.env.NODE_ENV='development';assert.equal((await head('image.png')).headers['Cache-Control'],'no-cache');
});
