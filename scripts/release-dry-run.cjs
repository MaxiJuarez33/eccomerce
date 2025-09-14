#!/usr/bin/env node
/* Simple dry release script: reads version from package.json and suggests next versions */
const fs = require('fs');
const path = require('path');

const pkgPath = path.join(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath,'utf8'));
const current = pkg.version || '0.0.0';
const [maj, min, pat] = current.split('.').map(Number);
function v(a,b,c){return `${a}.${b}.${c}`}
const suggestions = {
  patch: v(maj, min, pat+1),
  minor: v(maj, min+1, 0),
  major: v(maj+1, 0, 0)
};
console.log('Current version:', current);
console.log('Suggested next versions:');
Object.entries(suggestions).forEach(([k,vv])=>console.log(` - ${k}: ${vv}`));
console.log('\nUpdate CHANGELOG.md (Unreleased -> chosen version) then run:');
console.log('  npm version <patch|minor|major> --no-git-tag-version');
console.log('  git add package.json CHANGELOG.md');
console.log('  git commit -m "chore(release): <version>"');
console.log('  git tag v<version>');
