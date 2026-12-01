import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('native high-volume guard is scoped per IP and domain with no forced rewrite or bot exclusion',()=>{
 const s=readFileSync(new URL('../netlify.toml',import.meta.url),'utf8');
 for(const p of ['from = "/*"','to = "/:splat"','window_limit = 600','window_size = 60','aggregate_by = ["ip", "domain"]'])assert.ok(s.includes(p));
 assert.doesNotMatch(s,/force\s*=\s*true|action\s*=\s*"rewrite"/);
 const robots=readFileSync(new URL('../public/robots.txt',import.meta.url),'utf8');
 assert.doesNotMatch(robots,/Disallow:\s*\/\s*(?:\n|$)/);
});
