import * as THREE from './vendor/three.module.js';
import { replacePanelTexture } from './panel-texture.js';
import { getHtmlRenderer } from './vendor/three-html-render/polyfill.mjs';

export function createSpinPanel(scene, getSpin, setSpin, recenter) {
  const host=document.createElement('div');
  host.style.cssText='position:fixed;left:-10000px;top:0;width:560px;pointer-events:none';
  host.setAttribute('aria-hidden','true');
  const form=document.createElement('div');form.className='xr-form';
  form.innerHTML=`<h2>Spin controls</h2><p class="xr-hint">Degrees per second · aim and pinch</p>
    <section class="xr-values">${['x','y','z'].map(axis=>`<label class="xr-row"><span>${axis.toUpperCase()}</span><button type="button" data-axis="${axis}" data-change="-1" aria-label="Decrease ${axis}">−</button><input type="number" data-axis="${axis}" min="-720" max="720" step="any" aria-label="${axis} spin"><button type="button" data-axis="${axis}" data-change="1" aria-label="Increase ${axis}">+</button></label>`).join('')}
    <details><summary>Sliders and step size</summary><div class="xr-sliders">${['x','y','z'].map(axis=>`<label>${axis.toUpperCase()}<input type="range" data-axis="${axis}" min="-180" max="180" step="1" aria-label="${axis} spin slider"></label>`).join('')}</div><p class="xr-hint">Sliders: −180 to 180°/s. Number fields: −720 to 720°/s.</p><div class="xr-steps">Step ${[1,5,15].map(n=>`<button type="button" data-step="${n}" aria-pressed="${n===5}">${n}°/s</button>`).join('')}</div></details>
    <div class="xr-panel-actions"><button type="button" data-zero>Zero spin</button><button type="button" data-recenter>Recenter cube</button></div></section>
    <section class="xr-editor" hidden><p class="xr-edit-title"></p><output class="xr-entry"></output><div class="xr-keypad">${['7','8','9','4','5','6','1','2','3','−','0','.','Clear','⌫','Apply'].map(key=>`<button type="button" data-key="${key}">${key}</button>`).join('')}</div><p class="xr-error" role="status"></p><button type="button" data-cancel>Cancel</button></section>
    <p class="xr-total"></p>`;
  host.appendChild(form);document.body.appendChild(host);
  const htmlRenderer=getHtmlRenderer();htmlRenderer.pixelRatio=1.5;
  const texture=new THREE.Texture();texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(.58,.5),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,toneMapped:false}));
  panel.visible=false;scene.add(panel);
  let increment=5, editing=null, draft='', fresh=true, painting=false, dirty=false;
  async function repaint(){
    if(!panel.visible)return;
    dirty=true;if(painting)return;painting=true;
    try {
      while(dirty){
        dirty=false;
        const image=await htmlRenderer.update(form);
        // The library reuses and resizes its canvas. Copy the completed paint
        // so a later async render cannot mutate the currently displayed image.
        const snapshot=document.createElement('canvas');
        snapshot.width=image.width;snapshot.height=image.height;
        snapshot.getContext('2d').drawImage(image,0,0);
        replacePanelTexture(panel.material,snapshot);
        const h=.58*form.offsetHeight/form.offsetWidth;
        if(Math.abs(panel.geometry.parameters.height-h)>.0001){panel.geometry.dispose();panel.geometry=new THREE.PlaneGeometry(.58,h);}
      }
    } catch(error){console.error('HTML control rendering failed',error);const status=document.getElementById('status');if(status)status.textContent='Could not render immersive controls. Refresh to retry.';}
    finally{painting=false;}
  }
  function draw(){
    for(const input of form.querySelectorAll('input[data-axis]')) input.value=String(getSpin()[input.dataset.axis]);
    form.querySelector('.xr-total').textContent=`${getSpin().length().toFixed(1)}°/s total · No slowdown`;
    repaint();
  }
  function change(axis,value){if(Number.isFinite(value)&&Math.abs(value)<=720){setSpin(axis,value);draw();}}
  function openEditor(axis){
    editing=axis;draft=String(getSpin()[axis]);fresh=true;
    form.querySelector('.xr-values').hidden=true;form.querySelector('.xr-editor').hidden=false;
    form.querySelector('.xr-edit-title').textContent=`${axis.toUpperCase()} spin · −720 to 720°/s`;
    form.querySelector('.xr-error').textContent='';form.querySelector('.xr-entry').textContent=draft;repaint();
  }
  function closeEditor(){editing=null;form.querySelector('.xr-values').hidden=false;form.querySelector('.xr-editor').hidden=true;draw();}
  form.addEventListener('input',event=>{
    const input=event.target;if(input.matches('input[data-axis]')&&input.value!==''&&input.validity.valid)change(input.dataset.axis,input.valueAsNumber);
  });
  form.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.hasAttribute('data-change'))change(button.dataset.axis,Math.max(-720,Math.min(720,getSpin()[button.dataset.axis]+Number(button.dataset.change)*increment)));
    if(button.hasAttribute('data-step')){increment=Number(button.dataset.step);form.querySelectorAll('[data-step]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));}
    if(button.hasAttribute('data-recenter'))recenter?.();
    if(button.hasAttribute('data-zero')){['x','y','z'].forEach(a=>setSpin(a,0));draw();}
    if(button.hasAttribute('data-cancel'))closeEditor();
    if(button.hasAttribute('data-key')){
      const key=button.dataset.key;
      if(key==='Apply'){
        const value=Number(draft);
        if(draft.trim()!==''&&Number.isFinite(value)&&Math.abs(value)<=720){change(editing,value);closeEditor();}
        else form.querySelector('.xr-error').textContent='Enter a number between −720 and 720.';
      }else{
        if(key==='Clear')draft='';
        else if(key==='⌫')draft=draft.slice(0,-1);
        else if(key==='−')draft=draft.startsWith('-')?draft.slice(1):'-'+draft;
        else {if(fresh)draft='';if(draft.length<12&&(key!=='.'||!draft.includes('.')))draft+=key;}
        fresh=false;form.querySelector('.xr-entry').textContent=draft||'0';
      }
    }
    repaint();
  });
  form.addEventListener('toggle',()=>repaint(),true);
  new ResizeObserver(()=>repaint()).observe(form);
  const raycaster=new THREE.Raycaster();
  const rotation=new THREE.Quaternion();
  // Keep the inner edge clear of the spinning cube as the form grows vertically.
  const localOffset=new THREE.Vector3(.78,-.12,-.96);
  const panelYaw=-Math.atan2(localOffset.x,-localOffset.z);
  const cursors=Array.from({length:2},()=>{
    const dot=new THREE.Mesh(new THREE.SphereGeometry(0.006,12,8),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false}));
    dot.renderOrder=10;dot.visible=false;scene.add(dot);return dot;
  });
  function hit(frame,space,source){
    if(!panel.visible || !source?.targetRaySpace)return null;
    const pose=frame.getPose(source.targetRaySpace,space);
    if(!pose)return null;
    raycaster.ray.origin.copy(pose.transform.position);
    rotation.copy(pose.transform.orientation);
    raycaster.ray.direction.set(0,0,-1).applyQuaternion(rotation);
    panel.updateMatrixWorld(true);
    return raycaster.intersectObject(panel,false)[0] || null;
  }
  function select(event,space){
    if(!space || painting || dirty)return;
    const intersection=hit(event.frame,space,event.inputSource);
    if(!intersection)return;
    const rect=form.getBoundingClientRect();
    const x=intersection.uv.x*rect.width,y=(1-intersection.uv.y)*rect.height;
    const target=Array.from(form.querySelectorAll('button,input,summary')).reverse().find(el=>{
      const r=el.getBoundingClientRect();
      return r.width&&r.height&&x>=r.left-rect.left&&x<=r.right-rect.left&&y>=r.top-rect.top&&y<=r.bottom-rect.top;
    });
    if(!target)return;
    if(target.matches('input[type=range]')){
      const r=target.getBoundingClientRect();
      const fraction=Math.max(0,Math.min(1,(x-(r.left-rect.left)-12)/(r.width-24)));
      target.value=String(Math.round(Number(target.min)+fraction*(Number(target.max)-Number(target.min))));
      target.dispatchEvent(new Event('input',{bubbles:true}));
    }else if(target.matches('input[type=number]'))openEditor(target.dataset.axis);
    else target.click();
    repaint();
  }
  function update(frame,space,sources){
    cursors.forEach(c=>c.visible=false);
    if(!frame||!space||!panel.visible)return;
    Array.from(sources).slice(0,2).forEach((source,i)=>{
      const intersection=hit(frame,space,source);
      if(intersection){cursors[i].visible=true;cursors[i].position.copy(intersection.point);}
    });
  }
  function place(position,orientation){
    panel.position.copy(localOffset).applyQuaternion(orientation).add(position);
    panel.quaternion.copy(orientation);
    panel.rotateY(panelYaw);
    panel.visible=true;repaint();
  }
  function hide(){panel.visible=false;cursors.forEach(c=>c.visible=false);if(editing!==null)closeEditor();}
  draw();
  function pointsAt(frame,space,source){return !!hit(frame,space,source);}
  return {draw,select,update,place,hide,pointsAt};
}
