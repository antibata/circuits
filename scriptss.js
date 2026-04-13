// ══════════════════════════════════════════════════════════════
// UTILIDADES COMPARTIDAS
// ══════════════════════════════════════════════════════════════
function intToBin(n, bits) {
  if (n < 0) n = n + Math.pow(2, bits);
  return (n >>> 0).toString(2).padStart(bits, '0').slice(-bits);
}
function binToInt(s){ return parseInt(s, 2); }
function clampBits(n, bits){ return ((n % Math.pow(2,bits)) + Math.pow(2,bits)) % Math.pow(2,bits); }
 
function makeBitCell(val, cls=''){
  const d = document.createElement('div');
  d.className = 'bit-c' + (val?' one':'') + (cls?' '+cls:'');
  d.textContent = val ? '1' : '0';
  return d;
}
 
function renderBits(container, binStr, extraCls=''){
  container.innerHTML = '';
  binStr.split('').forEach((b,i) => {
    const d = document.createElement('div');
    d.className = 'bit-c' + (b==='1'?' one':'') + (i===0?' msb':'') + (extraCls?' '+extraCls:'');
    d.textContent = b;
    container.appendChild(d);
  });
}
 
// Navegación tabs
function mainTab(id, e){
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.tabs-nav .tab-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('tab-'+id).classList.add('active');
  if(e) e.target.classList.add('active');
}
function subTab(id, e){
  ['formulario','visual'].forEach(s=>{
    document.getElementById('sub-'+s).style.display = s===id?'block':'none';
  });
  document.querySelectorAll('.sub-btn').forEach(b=>b.classList.remove('active'));
  if(e) e.target.classList.add('active');
}
function subTabS(id, e){
  ['half','full','ripple'].forEach(s=>{
    document.getElementById('sub-'+s).style.display = s===id?'block':'none';
  });
  document.querySelectorAll('#tab-sumador .sub-btn').forEach(b=>b.classList.remove('active'));
  if(e) e.target.classList.add('active');
}
 
// ══════════════════════════════════════════════════════════════
// MÓDULO A — CONSTRUCTOR MODO FORMULARIO
// ══════════════════════════════════════════════════════════════
let circuit = { inputs: ['A','B'], gates: [] };
let inputValues = {A:0, B:0};
 
function actualizarEntradas(){
  const n = parseInt(document.getElementById('numInputs').value);
  const names = ['A','B','C','D'].slice(0,n);
  circuit.inputs = names;
  inputValues = {};
  names.forEach(n => inputValues[n] = 0);
 
  // render toggle bits
  const container = document.getElementById('inputBits');
  container.innerHTML = '';
  names.forEach(name => {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:3px';
    const lbl = document.createElement('span');
    lbl.style.cssText = 'font-family:"JetBrains Mono",monospace;font-size:.62rem;color:var(--muted)';
    lbl.textContent = name;
    const cell = document.createElement('div');
    cell.className = 'bit-c';
    cell.id = 'inp-'+name;
    cell.textContent = '0';
    cell.onclick = () => {
      inputValues[name] ^= 1;
      cell.textContent = inputValues[name];
      cell.classList.toggle('one', inputValues[name]===1);
    };
    wrap.appendChild(lbl); wrap.appendChild(cell);
    container.appendChild(wrap);
  });
 
  actualizarSelectores();
}
 
function getNodos(){
  return [...circuit.inputs, ...circuit.gates.map(g=>g.id)];
}
 
function actualizarSelectores(){
  const nodos = getNodos();
  const tipo = document.getElementById('newGateType').value;
  const isUnary = tipo === 'NOT';
 
  ['gIn1','gIn2','outputNode'].forEach(id => {
    const s = document.getElementById(id);
    const prev = s.value;
    s.innerHTML = nodos.map(n=>`<option value="${n}">${n}</option>`).join('');
    if(nodos.includes(prev)) s.value = prev;
  });
 
  document.getElementById('in2field').style.opacity = isUnary ? '0.3' : '1';
  document.getElementById('gIn2').disabled = isUnary;
 
  const hasGates = circuit.gates.length > 0;
  document.getElementById('cardOutput').style.display = hasGates ? 'block' : 'none';
}
 
function actualizarInputsCompuerta(){
  actualizarSelectores();
}
 
function agregarCompuerta(){
  const tipo = document.getElementById('newGateType').value;
  const in1  = document.getElementById('gIn1').value;
  const in2  = document.getElementById('gIn2').value;
  const isUnary = tipo === 'NOT';
 
  const id = 'G' + (circuit.gates.length + 1);
  const gate = { id, tipo, entradas: isUnary ? [in1] : [in1, in2] };
  circuit.gates.push(gate);
 
  actualizarSelectores();
  renderGateList();
}
 
function renderGateList(){
  const list = document.getElementById('gateList');
  list.innerHTML = '';
 
  const errores = detectarErrores();
 
  circuit.gates.forEach((g, idx) => {
    const gErrs = errores.filter(e => e.gate === g.id);
    const div = document.createElement('div');
    div.className = 'gate-node' + (gErrs.length ? ' has-error' : '');
 
    const badge = document.createElement('div');
    badge.className = 'gate-badge';
    badge.textContent = g.id;
 
    const info = document.createElement('div');
    info.className = 'gate-info';
    info.textContent = `${g.tipo}  ←  ${g.entradas.join(', ')}`;
 
    const rm = document.createElement('button');
    rm.className = 'rm-btn';
    rm.textContent = '✕';
    rm.onclick = () => {
      circuit.gates.splice(idx, 1);
      actualizarSelectores();
      renderGateList();
    };
 
    div.appendChild(badge); div.appendChild(info); div.appendChild(rm);
 
    if(gErrs.length){
      const em = document.createElement('div');
      em.className = 'gate-err-msg';
      em.textContent = gErrs.map(e=>e.msg).join(' · ');
      div.appendChild(em);
    }
 
    list.appendChild(div);
  });
 
  // mostrar errores globales
  const errBox = document.getElementById('circuitErrors');
  const globalErrs = errores.filter(e => !e.gate);
  errBox.innerHTML = globalErrs.length
    ? `<div class="error-box">${globalErrs.map(e=>e.msg).join('<br>')}</div>` : '';
}
 
// DETECCIÓN DE ERRORES
function detectarErrores(){
  const errores = [];
  const nodos = getNodos();
 
  circuit.gates.forEach(g => {
    // entradas vacías o inexistentes
    g.entradas.forEach(e => {
      if(!nodos.includes(e))
        errores.push({ gate: g.id, msg: `Entrada "${e}" no existe` });
    });
 
    // ciclos (referencia a sí mismo)
    if(g.entradas.includes(g.id))
      errores.push({ gate: g.id, msg: 'Ciclo: se referencia a sí mismo' });
  });
 
  // detectar ciclos entre compuertas (DFS)
  const visited = new Set();
  const recStack = new Set();
  function hasCycle(nodo){
    if(recStack.has(nodo)) return true;
    if(visited.has(nodo)) return false;
    visited.add(nodo); recStack.add(nodo);
    const gate = circuit.gates.find(g=>g.id===nodo);
    if(gate){
      for(const e of gate.entradas){
        if(hasCycle(e)){ errores.push({msg:`Ciclo detectado en ${nodo}`}); return true; }
      }
    }
    recStack.delete(nodo);
    return false;
  }
  circuit.gates.forEach(g => { if(!visited.has(g.id)) hasCycle(g.id); });
 
  return errores;
}
 
function evaluarNodo(nodo, vals){
  if(vals[nodo] !== undefined) return vals[nodo];
  const gate = circuit.gates.find(g=>g.id===nodo);
  if(!gate) return 0;
  const ins = gate.entradas.map(e => evaluarNodo(e, vals));
  let r;
  switch(gate.tipo){
    case 'AND':  r = ins.every(v=>v===1) ? 1 : 0; break;
    case 'OR':   r = ins.some(v=>v===1) ? 1 : 0; break;
    case 'NOT':  r = ins[0]===1 ? 0 : 1; break;
    case 'XOR':  r = ins.reduce((a,b)=>a^b,0); break;
    case 'NAND': r = ins.every(v=>v===1) ? 0 : 1; break;
    case 'NOR':  r = ins.some(v=>v===1) ? 0 : 1; break;
    default: r = 0;
  }
  vals[nodo] = r;
  return r;
}
 
function evaluarCircuito(){
  const errores = detectarErrores();
  if(errores.length){ renderGateList(); return; }
 
  const output = document.getElementById('outputNode').value;
  const vals = {...inputValues};
  const resultado = evaluarNodo(output, vals);
 
  // mostrar resultado de cada nodo
  const list = document.getElementById('gateList');
  const nodes = list.querySelectorAll('.gate-node');
  circuit.gates.forEach((g, i) => {
    const r = vals[g.id] ?? evaluarNodo(g.id, {...inputValues});
    const existing = nodes[i].querySelector('.gate-result');
    if(existing) existing.remove();
    const rv = document.createElement('div');
    rv.className = 'gate-result' + (r===0?' zero':'');
    rv.textContent = r;
    nodes[i].appendChild(rv);
  });
 
  document.getElementById('circuitResult').innerHTML =
    `<div class="result-val">Salida ${output} = ${resultado}</div>`;
 
  // expresión booleana
  const expr = generarExpresion(output);
  const exprEl = document.getElementById('circuitExpr');
  exprEl.textContent = `F = ${expr}`;
  exprEl.style.display = 'block';
}
 
function generarExpresion(nodo){
  if(circuit.inputs.includes(nodo)) return nodo;
  const gate = circuit.gates.find(g=>g.id===nodo);
  if(!gate) return nodo;
  const exprs = gate.entradas.map(e=>generarExpresion(e));
  switch(gate.tipo){
    case 'AND':  return `(${exprs.join(' · ')})`;
    case 'OR':   return `(${exprs.join(' + ')})`;
    case 'NOT':  return `${exprs[0]}̄`;
    case 'XOR':  return `(${exprs.join(' ⊕ ')})`;
    case 'NAND': return `(${exprs.join(' · ')})̄`;
    case 'NOR':  return `(${exprs.join(' + ')})̄`;
    default: return nodo;
  }
}
 
function generarTablaCircuito(){
  const output = document.getElementById('outputNode').value;
  const n = circuit.inputs.length;
  const rows = Math.pow(2, n);
  const tabla = document.getElementById('circuitTable');
  tabla.innerHTML = '';
 
  // header
  const thead = tabla.createTHead();
  const hr = thead.insertRow();
  [...circuit.inputs, ...circuit.gates.map(g=>g.id), 'OUT'].forEach((h,i) => {
    const th = document.createElement('th');
    th.textContent = h;
    if(i === circuit.inputs.length) th.style.borderLeft = '2px solid var(--border)';
    hr.appendChild(th);
  });
 
  const tbody = tabla.createTBody();
  for(let i=0; i<rows; i++){
    const row = tbody.insertRow();
    const vals = {};
    circuit.inputs.forEach((inp,j) => {
      vals[inp] = (i >> (n-1-j)) & 1;
    });
 
    const gateVals = circuit.gates.map(g => evaluarNodo(g.id, {...vals}));
    const out = evaluarNodo(output, {...vals});
 
    // detectar tautología/contradicción
    circuit.inputs.forEach((inp,j) => {
      const td = row.insertCell();
      td.textContent = vals[inp];
      td.className = vals[inp]===1 ? 'v1' : 'v0';
    });
    circuit.gates.forEach((g,j) => {
      const td = row.insertCell();
      td.textContent = gateVals[j];
      td.className = (gateVals[j]===1?'v1':'v0') + (j===0?' sep':'');
    });
    const tdOut = row.insertCell();
    tdOut.textContent = out;
    tdOut.className = 'v1 sep';
    if(out===0) tdOut.className = 'v0 sep';
 
    // resaltar fila actual
    if(circuit.inputs.every((inp,j) => vals[inp] === inputValues[inp])){
      row.classList.add('hl');
    }
  }
 
  // detectar tautología / contradicción
  let allOnes = true, allZeros = true;
  for(let i=0; i<rows; i++){
    const vals = {};
    circuit.inputs.forEach((inp,j) => vals[inp] = (i>>(n-1-j))&1);
    const out = evaluarNodo(output, {...vals});
    if(out===0) allOnes=false;
    if(out===1) allZeros=false;
  }
 
  const warnEl = document.getElementById('circuitErrors');
  if(allOnes)  warnEl.innerHTML += '<div class="warn-box">⚠ Tautología: este circuito produce siempre 1</div>';
  if(allZeros) warnEl.innerHTML += '<div class="warn-box">⚠ Contradicción: este circuito produce siempre 0</div>';
 
  document.getElementById('circuitTableWrap').style.display = 'block';
}
 
function limpiarCircuito(){
  circuit.gates = [];
  inputValues = {A:0, B:0};
  actualizarEntradas();
  document.getElementById('gateList').innerHTML = '';
  document.getElementById('circuitErrors').innerHTML = '';
  document.getElementById('circuitResult').innerHTML = '';
  document.getElementById('circuitExpr').style.display='none';
  document.getElementById('circuitTableWrap').style.display='none';
  document.getElementById('cardOutput').style.display='none';
}
 
// ══════════════════════════════════════════════════════════════
// MÓDULO B — CONSTRUCTOR MODO VISUAL (Canvas SVG)
// ══════════════════════════════════════════════════════════════
let canvasGates=[], canvasWires=[], activeTool='AND', wireStart=null;
const GATE_W=80, GATE_H=50;
 
function setTool(t, btn){
  activeTool=t;
  document.querySelectorAll('.tool-btn').forEach(b=>b.classList.remove('sel'));
  btn.classList.add('sel');
  wireStart=null;
}
 
function clearCanvas(){
  canvasGates=[]; canvasWires=[]; wireStart=null;
  renderCanvas();
  document.getElementById('canvasResult').innerHTML='';
  document.getElementById('canvasTableWrap').style.display='none';
}
 
function renderCanvas(){
  const svg = document.getElementById('circuitCanvas');
  svg.innerHTML='';
 
  // defs for arrowhead
  svg.innerHTML=`<defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
    <path d="M0,0 L0,6 L8,3 z" fill="var(--accent)"/></marker></defs>`;
 
  // wires
  canvasWires.forEach(w => {
    const from = getPortPos(w.from.gate, w.from.port, 'out');
    const to   = getPortPos(w.to.gate,   w.to.port,   'in');
    if(!from||!to) return;
    const line = document.createElementNS('http://www.w3.org/2000/svg','path');
    const mx = (from.x+to.x)/2;
    line.setAttribute('d',`M${from.x},${from.y} C${mx},${from.y} ${mx},${to.y} ${to.x},${to.y}`);
    line.setAttribute('stroke', w.val===1 ? 'var(--accent)':'var(--muted)');
    line.setAttribute('stroke-width','2');
    line.setAttribute('fill','none');
    line.setAttribute('marker-end','url(#arr)');
    svg.appendChild(line);
  });
 
  // gates
  canvasGates.forEach((g,i) => {
    const grp = document.createElementNS('http://www.w3.org/2000/svg','g');
    grp.setAttribute('transform',`translate(${g.x},${g.y})`);
    grp.style.cursor='pointer';
 
    // body
    const rect = document.createElementNS('http://www.w3.org/2000/svg','rect');
    rect.setAttribute('width',GATE_W); rect.setAttribute('height',GATE_H);
    rect.setAttribute('rx','6');
    rect.setAttribute('fill','var(--panel)');
    rect.setAttribute('stroke', g.tipo==='INPUT'?'var(--accent3)':'var(--accent4)');
    rect.setAttribute('stroke-width','1.5');
    grp.appendChild(rect);
 
    // label
    const txt = document.createElementNS('http://www.w3.org/2000/svg','text');
    txt.setAttribute('x',GATE_W/2); txt.setAttribute('y',GATE_H/2+4);
    txt.setAttribute('text-anchor','middle');
    txt.setAttribute('font-family','JetBrains Mono,monospace');
    txt.setAttribute('font-size','11');
    txt.setAttribute('font-weight','700');
    txt.setAttribute('fill', g.tipo==='INPUT'?'var(--accent3)':'var(--code)');
    txt.textContent = g.tipo==='INPUT' ? `${g.label}=${g.val??0}` : g.tipo;
    grp.appendChild(txt);
 
    // id label
    const idTxt = document.createElementNS('http://www.w3.org/2000/svg','text');
    idTxt.setAttribute('x',GATE_W/2); idTxt.setAttribute('y',10);
    idTxt.setAttribute('text-anchor','middle');
    idTxt.setAttribute('font-family','JetBrains Mono,monospace');
    idTxt.setAttribute('font-size','8');
    idTxt.setAttribute('fill','var(--muted)');
    idTxt.textContent = g.id;
    grp.appendChild(idTxt);
 
    // ports
    const numIn = g.tipo==='NOT'||g.tipo==='INPUT'?1:2;
    for(let p=0;p<numIn;p++){
      const py = numIn===1 ? GATE_H/2 : (p+1)*GATE_H/(numIn+1);
      const circ=document.createElementNS('http://www.w3.org/2000/svg','circle');
      circ.setAttribute('cx',0); circ.setAttribute('cy',py); circ.setAttribute('r',5);
      circ.setAttribute('fill','var(--panel)'); circ.setAttribute('stroke','var(--accent4)');
      circ.setAttribute('stroke-width','1.5'); circ.style.cursor='pointer';
      circ.onclick=(e)=>{e.stopPropagation(); handlePortClick(i,'in',p);};
      grp.appendChild(circ);
    }
    // out port
    if(g.tipo!=='INPUT'){
      const oc=document.createElementNS('http://www.w3.org/2000/svg','circle');
      oc.setAttribute('cx',GATE_W); oc.setAttribute('cy',GATE_H/2); oc.setAttribute('r',5);
      oc.setAttribute('fill','var(--panel)'); oc.setAttribute('stroke','var(--accent)');
      oc.setAttribute('stroke-width','1.5'); oc.style.cursor='pointer';
      oc.onclick=(e)=>{e.stopPropagation(); handlePortClick(i,'out',0);};
      grp.appendChild(oc);
    }
 
    // click gate = toggle INPUT val / delete
    grp.onclick=()=>{
      if(g.tipo==='INPUT'){
        g.val=(g.val??0)^1;
        renderCanvas();
      }
    };
    grp.oncontextmenu=(e)=>{
      e.preventDefault();
      canvasGates.splice(i,1);
      canvasWires=canvasWires.filter(w=>w.from.gate!==i&&w.to.gate!==i);
      renderCanvas();
    };
 
    svg.appendChild(grp);
  });
 
  // wire-in-progress
  if(wireStart){
    const from=getPortPos(wireStart.gate,wireStart.port,wireStart.portType);
    if(from){
      const line=document.createElementNS('http://www.w3.org/2000/svg','line');
      line.setAttribute('x1',from.x); line.setAttribute('y1',from.y);
      line.setAttribute('x2',from.x+40); line.setAttribute('y2',from.y);
      line.setAttribute('stroke','var(--accent3)'); line.setAttribute('stroke-width','1.5');
      line.setAttribute('stroke-dasharray','5,3');
      svg.appendChild(line);
    }
  }
}
 
function getPortPos(gateIdx, portIdx, portType){
  const g=canvasGates[gateIdx]; if(!g) return null;
  const numIn = g.tipo==='NOT'||g.tipo==='INPUT'?1:2;
  if(portType==='in'){
    const py = numIn===1?GATE_H/2:(portIdx+1)*GATE_H/(numIn+1);
    return {x:g.x, y:g.y+py};
  } else {
    return {x:g.x+GATE_W, y:g.y+GATE_H/2};
  }
}
 
function handlePortClick(gateIdx, portType, portIdx){
  if(activeTool!=='WIRE'){ return; }
  if(!wireStart){
    wireStart={gate:gateIdx, port:portIdx, portType};
  } else {
    if(wireStart.gate===gateIdx) { wireStart=null; return; }
    canvasWires.push({
      from:{gate:wireStart.portType==='out'?wireStart.gate:gateIdx, port:0},
      to:{gate:wireStart.portType==='in'?wireStart.gate:gateIdx, port:wireStart.portType==='in'?wireStart.port:portIdx},
      val:0
    });
    wireStart=null;
    renderCanvas();
  }
}
 
document.getElementById('circuitCanvas').addEventListener('click', e => {
  if(activeTool==='WIRE'||activeTool==='INPUT') {
    if(activeTool==='INPUT'){
      const rect=e.currentTarget.getBoundingClientRect();
      const x=e.clientX-rect.left-GATE_W/2;
      const y=e.clientY-rect.top-GATE_H/2;
      const label=['A','B','C','D','E'][canvasGates.filter(g=>g.tipo==='INPUT').length]||'X';
      canvasGates.push({id:'IN'+(canvasGates.length+1),tipo:'INPUT',label,val:0,x,y});
      renderCanvas();
    }
    return;
  }
  const rect=e.currentTarget.getBoundingClientRect();
  const x=e.clientX-rect.left-GATE_W/2;
  const y=e.clientY-rect.top-GATE_H/2;
  canvasGates.push({id:'G'+(canvasGates.length+1),tipo:activeTool,x,y,val:null});
  renderCanvas();
});
 
function evaluarCanvas(){
  // evaluación topológica
  const vals={};
  canvasGates.forEach(g=>{ if(g.tipo==='INPUT') vals[g.id]=g.val??0; });
 
  // construir mapa de conexiones
  function getInputsOf(gateIdx){
    return canvasWires.filter(w=>w.to.gate===gateIdx).map(w=>canvasGates[w.from.gate]?.id);
  }
 
  function evalGate(id){
    if(vals[id]!==undefined) return vals[id];
    const idx=canvasGates.findIndex(g=>g.id===id);
    const g=canvasGates[idx]; if(!g) return 0;
    const ins=getInputsOf(idx).map(n=>evalGate(n));
    let r;
    switch(g.tipo){
      case 'AND':  r=ins.every(v=>v===1)?1:0; break;
      case 'OR':   r=ins.some(v=>v===1)?1:0; break;
      case 'NOT':  r=ins[0]===1?0:1; break;
      case 'XOR':  r=ins.reduce((a,b)=>a^b,0); break;
      case 'NAND': r=ins.every(v=>v===1)?0:1; break;
      case 'NOR':  r=ins.some(v=>v===1)?0:1; break;
      default: r=0;
    }
    vals[id]=r;
    return r;
  }
 
  canvasGates.forEach(g=>{ if(!vals[g.id]) evalGate(g.id); });
 
  // actualizar colores de cables
  canvasWires.forEach(w=>{
    const fromId=canvasGates[w.from.gate]?.id;
    w.val=vals[fromId]??0;
  });
  renderCanvas();
 
  const outputs=canvasGates.filter(g=>g.tipo!=='INPUT');
  const resultHtml=outputs.map(g=>`<span style="font-family:'JetBrains Mono',monospace;color:var(--${vals[g.id]===1?'accent':'muted'})">${g.id}=${vals[g.id]??'?'}</span>`).join('  ');
  document.getElementById('canvasResult').innerHTML=`<div class="info-box" style="margin-top:.6rem">${resultHtml}</div>`;
}
 
function tablaCanvas(){
  const inputs=canvasGates.filter(g=>g.tipo==='INPUT');
  if(!inputs.length){ document.getElementById('canvasResult').innerHTML='<div class="error-box">No hay entradas definidas</div>'; return; }
  const n=inputs.length, rows=Math.pow(2,n);
  const tabla=document.getElementById('canvasTable'); tabla.innerHTML='';
  const gates=canvasGates.filter(g=>g.tipo!=='INPUT');
 
  const thead=tabla.createTHead(); const hr=thead.insertRow();
  [...inputs.map(g=>g.label||g.id),...gates.map(g=>g.id)].forEach((h,i)=>{
    const th=document.createElement('th'); th.textContent=h;
    if(i===inputs.length) th.style.borderLeft='2px solid var(--border)';
    hr.appendChild(th);
  });
 
  function evalAll(inVals){
    const vals={...inVals};
    function evalG(id){
      if(vals[id]!==undefined) return vals[id];
      const idx=canvasGates.findIndex(g=>g.id===id);
      const g=canvasGates[idx]; if(!g) return 0;
      const ins=canvasWires.filter(w=>w.to.gate===idx).map(w=>evalG(canvasGates[w.from.gate]?.id));
      let r;
      switch(g.tipo){
        case 'AND': r=ins.every(v=>v===1)?1:0; break;
        case 'OR':  r=ins.some(v=>v===1)?1:0; break;
        case 'NOT': r=ins[0]===1?0:1; break;
        case 'XOR': r=ins.reduce((a,b)=>a^b,0); break;
        case 'NAND':r=ins.every(v=>v===1)?0:1; break;
        case 'NOR': r=ins.some(v=>v===1)?0:1; break;
        default: r=0;
      }
      return vals[id]=r;
    }
    canvasGates.forEach(g=>evalG(g.id));
    return vals;
  }
 
  const tbody=tabla.createTBody();
  for(let i=0;i<rows;i++){
    const row=tbody.insertRow();
    const inVals={};
    inputs.forEach((g,j)=>{ inVals[g.id]=(i>>(n-1-j))&1; });
    const vals=evalAll(inVals);
    inputs.forEach(g=>{ const td=row.insertCell(); td.textContent=vals[g.id]; td.className=vals[g.id]?'v1':'v0'; });
    gates.forEach((g,j)=>{ const td=row.insertCell(); td.textContent=vals[g.id]??0; td.className=(vals[g.id]?'v1':'v0')+(j===0?' sep':''); });
  }
  document.getElementById('canvasTableWrap').style.display='block';
}
 
// ══════════════════════════════════════════════════════════════
// MÓDULO C — SUMADORES
// ══════════════════════════════════════════════════════════════
function halfAdder(a, b){ return { S: a^b, C: a&b }; }
 
function fullAdder(a, b, cin){
  const ha1 = halfAdder(a, b);
  const ha2 = halfAdder(ha1.S, cin);
  return { S: ha2.S, Cout: ha1.C | ha2.C };
}
 
function toggleBit(id){
  const el=document.getElementById(id);
  const v=el.textContent==='0'?1:0;
  el.textContent=v;
  el.classList.toggle('one', v===1);
}
 
function getBit(id){ return document.getElementById(id).textContent==='1'?1:0; }
 
function calcHalfAdder(){
  const a=getBit('ha-a'), b=getBit('ha-b');
  const {S,C}=halfAdder(a,b);
  document.getElementById('ha-result').innerHTML=`
    <div class="ual-diagram" style="margin-top:.8rem">
      <div class="ual-title">resultado half adder</div>
      <div class="ual-flow">
        <div class="ual-line">Entradas: A=${a}, B=${b}</div>
        <div class="ual-line accent">S (suma)   = A ⊕ B = ${a} ⊕ ${b} = ${S}</div>
        <div class="ual-line ${C?'warn':''}">C (carry)  = A · B = ${a} · ${b} = ${C}</div>
        <div class="ual-line">Interpretación: ${a} + ${b} = ${S}${C?` con carry`:`(sin carry)`}</div>
      </div>
    </div>`;
  buildHATable();
}
 
function buildHATable(){
  const t=document.getElementById('ha-table'); t.innerHTML='';
  const thead=t.createTHead(); const hr=thead.insertRow();
  ['A','B','S (A⊕B)','C (A·B)'].forEach(h=>{ const th=document.createElement('th'); th.textContent=h; hr.appendChild(th); });
  const tb=t.createTBody();
  [[0,0],[0,1],[1,0],[1,1]].forEach(([a,b])=>{
    const {S,C}=halfAdder(a,b);
    const row=tb.insertRow();
    const ca=getBit('ha-a'), cb=getBit('ha-b');
    if(a===ca&&b===cb) row.classList.add('hl');
    [a,b,S,C].forEach((v,i)=>{ const td=row.insertCell(); td.textContent=v; td.className=(v?'v1':'v0')+(i===2?' sep':''); });
  });
}
 
function calcFullAdder(){
  const a=getBit('fa-a'), b=getBit('fa-b'), cin=getBit('fa-cin');
  const {S,Cout}=fullAdder(a,b,cin);
  const ha1=halfAdder(a,b);
  const ha2=halfAdder(ha1.S,cin);
  document.getElementById('fa-result').innerHTML=`
    <div class="ual-diagram" style="margin-top:.8rem">
      <div class="ual-title">resultado full adder (2 half adders)</div>
      <div class="ual-flow">
        <div class="ual-line">Entradas: A=${a}, B=${b}, Cin=${cin}</div>
        <div class="ual-line">Half Adder 1: S1 = ${a}⊕${b} = ${ha1.S}  ·  C1 = ${a}·${b} = ${ha1.C}</div>
        <div class="ual-line">Half Adder 2: S2 = ${ha1.S}⊕${cin} = ${ha2.S}  ·  C2 = ${ha1.S}·${cin} = ${ha2.C}</div>
        <div class="ual-line accent">S (suma)    = ${S}   →  A ⊕ B ⊕ Cin</div>
        <div class="ual-line ${Cout?'warn':''}">Cout (carry) = ${Cout}  →  (A·B) + (Cin·(A⊕B))</div>
        <div class="ual-line">Resultado: ${a} + ${b} + ${cin}(Cin) = ${S} carry ${Cout}</div>
      </div>
    </div>`;
  buildFATable();
}
 
function buildFATable(){
  const t=document.getElementById('fa-table'); t.innerHTML='';
  const thead=t.createTHead(); const hr=thead.insertRow();
  ['A','B','Cin','S','Cout'].forEach(h=>{ const th=document.createElement('th'); th.textContent=h; hr.appendChild(th); });
  const tb=t.createTBody();
  for(let i=0;i<8;i++){
    const a=(i>>2)&1, b=(i>>1)&1, cin=i&1;
    const {S,Cout}=fullAdder(a,b,cin);
    const row=tb.insertRow();
    const ca=getBit('fa-a'),cb=getBit('fa-b'),cc=getBit('fa-cin');
    if(a===ca&&b===cb&&cin===cc) row.classList.add('hl');
    [a,b,cin,S,Cout].forEach((v,i)=>{ const td=row.insertCell(); td.textContent=v; td.className=(v?'v1':'v0')+(i===3?' sep':''); });
  }
}
 
// Ripple Carry
function initRCA(){
  ['rca-a','rca-b'].forEach(id=>{
    const container=document.getElementById(id);
    container.innerHTML='';
    for(let i=3;i>=0;i--){
      const cell=document.createElement('div');
      cell.className='bit-c';
      cell.id=`${id}-${i}`;
      cell.textContent='0';
      cell.onclick=()=>{
        const v=cell.textContent==='0'?1:0;
        cell.textContent=v;
        cell.classList.toggle('one',v===1);
        updateRCADec();
      };
      container.appendChild(cell);
    }
  });
  updateRCADec();
}
 
function getRCAVal(id){
  let v=0;
  for(let i=3;i>=0;i--){
    const bit=document.getElementById(`${id}-${i}`)?.textContent==='1'?1:0;
    v|=(bit<<i);
  }
  return v;
}
 
function updateRCADec(){
  document.getElementById('rca-a-dec').textContent='decimal: '+getRCAVal('rca-a');
  document.getElementById('rca-b-dec').textContent='decimal: '+getRCAVal('rca-b');
}
 
function calcRipple(){
  const A=getRCAVal('rca-a'), B=getRCAVal('rca-b');
  const aBin=intToBin(A,4).split('').map(Number);
  const bBin=intToBin(B,4).split('').map(Number);
  const stages=[], sums=[];
  let cin=0;
  for(let i=3;i>=0;i--){
    const {S,Cout}=fullAdder(aBin[i],bBin[i],cin);
    stages.unshift({bit:i,a:aBin[i],b:bBin[i],cin,S,Cout});
    sums.unshift(S);
    cin=Cout;
  }
  const resultado=cin*16+(sums[0]*8+sums[1]*4+sums[2]*2+sums[3]);
  const stagesHtml=stages.map(s=>`
    <div class="stage">
      <div class="stage-title">FA${s.bit} — Bit ${s.bit}</div>
      <div class="stage-row">
        <span>A${s.bit}=${s.a}</span><span>B${s.bit}=${s.b}</span>
        <span class="${s.cin?'stage-val carry':'stage-val zero'}">Cin=${s.cin}</span>
        <span class="arrow">→</span>
        <span class="${s.S?'stage-val':'stage-val zero'}">S=${s.S}</span>
        <span class="${s.Cout?'stage-val carry':'stage-val zero'}">Cout=${s.Cout}</span>
      </div>
    </div>`).join('');
 
  document.getElementById('rca-result').innerHTML=`
    <div class="ual-diagram" style="margin-top:.8rem">
      <div class="ual-title">propagación de carry — ${A} + ${B}</div>
      <div class="adder-stages">${stagesHtml}</div>
      <div class="ual-line accent" style="margin-top:.8rem;font-size:.9rem">
        Resultado: ${cin?'1':'0'}${sums.join('')} = ${resultado} decimal
        ${resultado>15?'  ·  <span style="color:var(--accent3)">⚠ Carry final = 1 (desborde)</span>':''}
      </div>
      <div class="bits-row" style="margin-top:.6rem" id="rcaBitsResult"></div>
    </div>`;
 
  const resBin=intToBin(resultado,5);
  const bitsEl=document.getElementById('rcaBitsResult');
  resBin.split('').forEach((b,i)=>{
    const cell=document.createElement('div');
    cell.className='bit-c'+(b==='1'?' one':'')+(i===0?' carry':'');
    cell.textContent=b;
    if(i===0){ const lbl=document.createElement('div'); lbl.style.cssText='font-size:.55rem;color:var(--accent3);text-align:center'; lbl.textContent='Cout'; }
    bitsEl.appendChild(cell);
  });
}
 
// ══════════════════════════════════════════════════════════════
// MÓDULO D — UAL
// ══════════════════════════════════════════════════════════════
const BITS=4;
const MASK=Math.pow(2,BITS)-1;
const HALF=Math.pow(2,BITS-1);
const MAX =Math.pow(2,BITS);
 
function initUALBits(){
  ['ual-a','ual-b'].forEach(id=>{
    const container=document.getElementById(id);
    container.innerHTML='';
    for(let i=BITS-1;i>=0;i--){
      const cell=document.createElement('div');
      cell.className='bit-c';
      cell.id=`${id}-${i}`;
      cell.textContent='0';
      cell.onclick=()=>{
        const v=cell.textContent==='0'?1:0;
        cell.textContent=v; cell.classList.toggle('one',v===1);
        updateUALDec();
      };
      container.appendChild(cell);
    }
  });
  updateUALDec();
}
 
function getUALVal(id){
  let v=0;
  for(let i=BITS-1;i>=0;i--){
    const b=document.getElementById(`${id}-${i}`)?.textContent==='1'?1:0;
    v|=(b<<i);
  }
  return v;
}
 
function updateUALDec(){
  const a=getUALVal('ual-a'), b=getUALVal('ual-b');
  document.getElementById('ual-a-dec').textContent=`decimal: ${a}  (${intToBin(a,BITS)})`;
  document.getElementById('ual-b-dec').textContent=`decimal: ${b}  (${intToBin(b,BITS)})`;
}
 
function ejecutarUAL(){
  const A=getUALVal('ual-a'), B=getUALVal('ual-b');
  const opcode=document.getElementById('ual-opcode').value;
  const ops={'000':'AND','001':'OR','010':'XOR','011':'NOT','100':'ADD','101':'SUB','110':'SHL','111':'SHR'};
  const op=ops[opcode];
 
  // resaltar fila en tabla de opcodes
  document.querySelectorAll('.opcode-table tr').forEach(r=>r.classList.remove('active-op'));
  const activeRow=document.querySelector(`.opcode-table tr[data-op="${opcode}"]`);
  if(activeRow) activeRow.classList.add('active-op');
 
  let resultado, CF=0, OF=0, SF=0, ZF=0, flujo=[];
 
  flujo.push(`Opcode: ${opcode} → Operación: ${op}`);
  flujo.push(`A = ${intToBin(A,BITS)} (${A})    B = ${intToBin(B,BITS)} (${B})`);
 
  switch(op){
    case 'AND':
      resultado=A&B&MASK;
      flujo.push(`AND bit a bit: ${intToBin(A,BITS)} & ${intToBin(B,BITS)} = ${intToBin(resultado,BITS)}`);
      break;
    case 'OR':
      resultado=A|B;
      flujo.push(`OR bit a bit: ${intToBin(A,BITS)} | ${intToBin(B,BITS)} = ${intToBin(resultado,BITS)}`);
      break;
    case 'XOR':
      resultado=(A^B)&MASK;
      flujo.push(`XOR bit a bit: ${intToBin(A,BITS)} ^ ${intToBin(B,BITS)} = ${intToBin(resultado,BITS)}`);
      break;
    case 'NOT':
      resultado=(~A)&MASK;
      flujo.push(`NOT A: ~${intToBin(A,BITS)} = ${intToBin(resultado,BITS)}`);
      flujo.push(`Máscara ${BITS} bits aplicada: & ${intToBin(MASK,BITS)}`);
      break;
    case 'ADD':{
      const sum=A+B;
      CF=sum>=MAX?1:0;
      resultado=sum&MASK;
      OF=(A<HALF&&B<HALF&&resultado>=HALF)||(A>=HALF&&B>=HALF&&resultado<HALF)?1:0;
      flujo.push(`Suma: ${A} + ${B} = ${sum}`);
      if(CF) flujo.push(`⚠ ${sum} ≥ ${MAX} → desborde, resultado truncado a ${BITS} bits`);
      flujo.push(`Usa internamente el Ripple Carry Adder`);
      // mostrar stages del RCA
      const aBin=intToBin(A,BITS).split('').map(Number);
      const bBin=intToBin(B,BITS).split('').map(Number);
      let cin=0;
      for(let i=BITS-1;i>=0;i--){
        const {S,Cout}=fullAdder(aBin[i],bBin[i],cin);
        flujo.push(`  FA${i}: ${aBin[i]}+${bBin[i]}+${cin}(cin)= S:${S} Cout:${Cout}`);
        cin=Cout;
      }
      break;
    }
    case 'SUB':{
      const comp2B=(~B+1)&MASK;
      const sum=A+comp2B;
      CF=A>=B?1:0;
      resultado=sum&MASK;
      OF=(A<HALF&&B>=HALF&&resultado>=HALF)||(A>=HALF&&B<HALF&&resultado<HALF)?1:0;
      flujo.push(`Resta via complemento a 2:`);
      flujo.push(`  comp2(B=${B}) = ~${intToBin(B,BITS)}+1 = ${intToBin(comp2B,BITS)} (${comp2B})`);
      flujo.push(`  A + comp2(B) = ${A} + ${comp2B} = ${sum}`);
      flujo.push(`  Resultado truncado: ${resultado}`);
      if(!CF) flujo.push(`  CF=0: hubo borrow (A < B)`);
      break;
    }
    case 'SHL':
      CF=(A&HALF)?1:0;
      resultado=(A<<1)&MASK;
      flujo.push(`Desplazamiento izquierda: ${intToBin(A,BITS)} → ${intToBin(resultado,BITS)}`);
      flujo.push(`Bit desplazado hacia CF: ${CF}`);
      flujo.push(`Equivale a multiplicar por 2 (si no hay overflow)`);
      break;
    case 'SHR':
      CF=A&1;
      resultado=(A>>1)&MASK;
      flujo.push(`Desplazamiento derecha: ${intToBin(A,BITS)} → ${intToBin(resultado,BITS)}`);
      flujo.push(`Bit desplazado hacia CF: ${CF}`);
      flujo.push(`Equivale a dividir por 2 (parte entera)`);
      break;
  }
 
  SF=resultado>=HALF?1:0;
  ZF=resultado===0?1:0;
  flujo.push(`SF = ${SF}  (bit MSB del resultado)`);
  flujo.push(`ZF = ${ZF}  (resultado ${resultado===0?'=':'≠'} 0)`);
 
  // mostrar resultado
  document.getElementById('ual-result-card').style.display='block';
  document.getElementById('ual-jump-card').style.display='block';
 
  const flowHtml=flujo.map((l,i)=>{
    const cls=l.startsWith('⚠')?'err':l.startsWith('  ')&&!l.includes('FA')?'':'';
    return `<div class="ual-line ${cls}">${l}</div>`;
  }).join('');
 
  document.getElementById('ual-flow-box').innerHTML=`
    <div class="ual-diagram">
      <div class="ual-title">flujo interno — operación ${op}</div>
      <div class="ual-flow">${flowHtml}</div>
    </div>
    <div class="result-val" style="margin-top:.7rem">
      ${intToBin(resultado,BITS)} = ${resultado} decimal
    </div>
    <div style="font-family:'JetBrains Mono',monospace;font-size:.75rem;color:var(--muted);margin-top:.3rem">
      oct: ${resultado.toString(8)}  ·  hex: ${resultado.toString(16).toUpperCase()}
    </div>`;
 
  // flags
  const flagsData=[
    {name:'CF',val:CF,desc:CF?'Carry/Borrow':'Sin carry'},
    {name:'OF',val:OF,desc:OF?'Overflow de signo':'Sin overflow'},
    {name:'SF',val:SF,desc:SF?'Resultado negativo':'Resultado positivo'},
    {name:'ZF',val:ZF,desc:ZF?'Resultado = 0':'Resultado ≠ 0'},
  ];
  document.getElementById('ual-flags').innerHTML=flagsData.map(f=>`
    <div class="flag-pill ${f.val?'on':''}">
      ${f.name}<span>${f.val}</span>
      <div style="font-size:.62rem;margin-top:2px">${f.desc}</div>
    </div>`).join('');
 
  // tabla de decisiones
  const jumps=[
    {inst:'JZ',  cond:'ZF = 1', flag:'ZF', taken:ZF===1,  meaning:'Salta si resultado es cero (igual)'},
    {inst:'JNZ', cond:'ZF = 0', flag:'ZF', taken:ZF===0,  meaning:'Salta si resultado no es cero'},
    {inst:'JC',  cond:'CF = 1', flag:'CF', taken:CF===1,  meaning:'Salta si hubo carry/borrow'},
    {inst:'JNC', cond:'CF = 0', flag:'CF', taken:CF===0,  meaning:'Salta si no hubo carry'},
    {inst:'JS',  cond:'SF = 1', flag:'SF', taken:SF===1,  meaning:'Salta si resultado negativo'},
    {inst:'JNS', cond:'SF = 0', flag:'SF', taken:SF===0,  meaning:'Salta si resultado positivo'},
    {inst:'JO',  cond:'OF = 1', flag:'OF', taken:OF===1,  meaning:'Salta si hay overflow de signo'},
    {inst:'JNO', cond:'OF = 0', flag:'OF', taken:OF===0,  meaning:'Salta si no hay overflow'},
  ];
  document.getElementById('jumpBody').innerHTML=jumps.map(j=>`
    <tr class="${j.taken?'jump-taken':''}">
      <td style="font-weight:700;color:var(--accent4)">${j.inst}</td>
      <td>${j.cond}</td>
      <td>${j.flag}</td>
      <td style="color:var(--${j.taken?'accent':'muted'})">${j.taken?'✓ SÍ':'✗ NO'}</td>
      <td style="font-size:.72rem;color:var(--muted)">${j.meaning}</td>
    </tr>`).join('');
}
 
// ══════════════════════════════════════════════════════════════
// INICIALIZACIÓN
// ══════════════════════════════════════════════════════════════
actualizarEntradas();
buildHATable();
buildFATable();
initRCA();
initUALBits();