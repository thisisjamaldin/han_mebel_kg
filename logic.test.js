import test from 'node:test';
import assert from 'node:assert/strict';
import {validMedia,postUrl,captionText,localHost,fingerprint} from './logic.js';
test('media restrictions',()=>{assert.ok(validMedia('image/jpeg',100));assert.ok(!validMedia('text/html',100));assert.ok(!validMedia('video/mp4',15000000));});
test('post URLs stay on Instagram',()=>{assert.equal(postUrl('https://instagram.com/p/Ab_3/?x=1'),'https://www.instagram.com/p/Ab_3/');for(const u of ['http://instagram.com/p/a','https://instagram.com.evil.test/p/a','https://x@instagram.com/p/a','https://instagram.com/direct/t/3'])assert.throws(()=>postUrl(u));});
test('caption and local host validation',()=>{assert.equal(captionText(' hi '),'hi');assert.throws(()=>captionText(''));assert.ok(localHost('localhost:4173',4173));assert.ok(!localHost('evil.test:4173',4173));});
test('message fingerprints distinguish threads',()=>assert.notEqual(fingerprint('1','hello'),fingerprint('2','hello')));
