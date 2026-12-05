import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

test('按需模块的在线响应不等待离线缓存写入，离线仍可从缓存读取',async () => {
  const handlers = {};
  const cacheWrites = Promise.withResolvers();
  const online = new Response('export const ready = true;');
  const saved = new Response('export const cached = true;');
  const url = 'http://localhost/src/learning/session.js';
  const puts = [];
  let offline = false;
  runInNewContext(await readFile(new URL('../sw.js',import.meta.url),'utf8'),{
    URL,Response,
    self:{registration:{scope:'http://localhost/'},addEventListener:(type,handler) => {handlers[type] = handler;}},
    fetch:async () => {if (offline) throw Error('offline'); return online;},
    caches:{open:async () => ({
      put:(key,value) => {puts.push([key,value]); return cacheWrites.promise;},
      match:async key => key === url ? saved : undefined,
    })},
  });
  function request() {
    let response, lifetime;
    handlers.fetch({request:{url,method:'GET',mode:'cors'},
      respondWith:value => {response = value;},waitUntil:value => {lifetime = value;}});
    return {response,lifetime};
  }
  const pending = request();
  try {
    assert.equal(await Promise.race([pending.response,cacheWrites.promise]),online);
    assert.equal(puts[0]?.[0],url);
    assert.equal(await puts[0][1].text(),'export const ready = true;');
  } finally {cacheWrites.resolve();}
  await pending.lifetime;
  offline = true;
  assert.equal(await request().response,saved);
});
