import {build} from 'esbuild';
import {readFileSync as read, writeFileSync as write} from 'node:fs';
const result = await build({entryPoints:['src/game.js'],bundle:true,minify:true,write:false,format:'iife'});
const template=read('src/index.html','utf8');
const script=result.outputFiles[0].text.replaceAll('</script','<\\/script');
write('index.html',template.replace('/*GAME*/',()=>script)+'\n<!--\n'+read('node_modules/three/LICENSE','utf8')+'\n-->');
