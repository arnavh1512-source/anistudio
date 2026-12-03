#!/usr/bin/env node
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';

const [packageDirectory, output] = process.argv.slice(2);
if (!packageDirectory || !output) throw new Error('Usage: build-three-mechanism.mjs <three package directory> <output.html>');
const packageFile = name => readFileSync(resolve(packageDirectory, name), 'utf8');
const {version} = JSON.parse(packageFile('package.json'));
if (version !== '0.183.2') throw new Error('The Three.js motion proof uses version 0.183.2');
const template = readFileSync(new URL('../examples/three-mechanism.html', import.meta.url), 'utf8');
const bundle = JSON.stringify({core: packageFile('build/three.core.js'), module: packageFile('build/three.module.js')})
  .replace(/<\/script/gi, '<\\/script');
mkdirSync(dirname(resolve(output)), {recursive: true});
writeFileSync(output, template.replace('/* @THREE_MODULES@ */ null', () => bundle));
