import test from 'node:test';
import assert from 'node:assert/strict';
import { MeshBasicMaterial } from '../dist/vendor/three.module.js';
import { replacePanelTexture } from '../dist/panel-texture.js';

test('form → taller keypad → form allocates new sources and disposes old textures',()=>{
  const material=new MeshBasicMaterial();
  const form=replacePanelTexture(material,{width:840,height:750});
  let disposed=0;form.addEventListener('dispose',()=>disposed++);
  const keypad=replacePanelTexture(material,{width:840,height:975});
  keypad.addEventListener('dispose',()=>disposed++);
  const back=replacePanelTexture(material,{width:840,height:750});
  assert.notEqual(form.source,keypad.source);
  assert.notEqual(keypad.source,back.source);
  assert.equal(disposed,2);
  assert.equal(material.map,back);
  assert.equal(back.image.height,750);
  assert.equal(back.generateMipmaps,false);
  assert.ok(back.version>0);
});

test('same-size keypad edits also upload a fresh, independent image',()=>{
  const material=new MeshBasicMaterial();
  const a=replacePanelTexture(material,{width:840,height:975});
  const b=replacePanelTexture(material,{width:840,height:975});
  assert.notEqual(a.source,b.source);
  assert.notEqual(a.image,b.image);
  assert.equal(material.map,b);
});
