import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
const read=p=>readFileSync(p,'utf8');
function walk(p){return readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(p,e.name)):[join(p,e.name)]);}
test('chat advisor is absent from production templates and client code',()=>{
  assert.equal(existsSync('src/components/Assistant.astro'),false);
  for(const p of ['src/components','src/pages','src/layouts','src/lib','src/styles'].flatMap(walk).filter(p=>/\.(astro|mjs|ts|css)$/.test(p))){
    assert.doesNotMatch(read(p),/openAssistant|<Assistant\b|chat-assistant-btn|drawer-chat-btn|data-open-chat|AI chat assistant|Chat with (?:an )?Advisor|use chat or Talk to Agent|\.btn-chat\b|id="ast-panel"/i,p);
  }
});
test('navigation and help CTAs retain real customer routes',()=>{
  assert.match(read('src/components/Header.astro'),/href="\/check-availability" class="btn btn-primary header-cta"/);
  assert.match(read('src/components/Header.astro'),/href="\/check-availability" class="btn btn-primary drawer-availability-cta"/);
  assert.match(read('src/pages/resources.astro'),/href="\/contact" class="btn btn-cta"/);
  assert.match(read('src/layouts/Base.astro'),/<SignUpForm\b/);
  assert.match(read('src/pages/contact.astro'),/id="contact-form"/);
});

test('header and drawer provide a search action',()=>{const h=read('src/components/Header.astro');assert.match(h,/class="btn btn-primary header-cta"[^>]*>\s*<svg[^>]*>[\s\S]*?<\/svg> Search<\/a>/);assert.match(h,/class="btn btn-primary drawer-availability-cta">\s*<svg[^>]*>[\s\S]*?<\/svg> Search<\/a>/);});
