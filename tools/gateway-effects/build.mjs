import fs from 'node:fs/promises';
import {build} from 'esbuild';
import postcss from 'postcss';
const root=new URL('./',import.meta.url),source=await fs.readFile(new URL('gateway.css',root),'utf8');
const css=postcss.parse(source);
css.walkRules(rule=>{let parent=rule.parent;while(parent){if(parent.type==='atrule'&&/keyframes$/.test(parent.name))return;parent=parent.parent;}rule.selectors=rule.selectors.map(selector=>'html[data-landing-scene="cosmos"] '+selector);});
await fs.writeFile(new URL('../../public/gateway-study.css',root),css.toString());
await build({entryPoints:[new URL('entry.jsx',root).pathname.replace(/^\/([A-Za-z]:)/,'$1')],outfile:new URL('../../public/gateway-study.js',root).pathname.replace(/^\/([A-Za-z]:)/,'$1'),bundle:true,minify:true,format:'iife',jsx:'automatic',target:['es2020'],legalComments:'inline'});
