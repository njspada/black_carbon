// Calculation/control regression checks without a browser. Does not verify rendering.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(__dirname+'/dashboard.html','utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const nodes=new Map(), pairInputs=new Map(),plots={};
function node(id){if(!nodes.has(id))nodes.set(id,{value:({compare:'flow',adjust:'raw',quality:'all',daytype:'all',bcmetric:'mean_bc',day:'2026-05-01'})[id]||'',selectedOptions:[{text:id}],style:{setProperty(){}},append(){},setAttribute(){},querySelector(){return node('cardinput')},hidden:false});return nodes.get(id)}
const views=['month','hour','day'].map(v=>({dataset:{view:v},setAttribute(){}}));
const document={getElementById:node,createElement:()=>node('card'+nodes.size),querySelectorAll:()=>views,querySelector:s=>{if(!pairInputs.has(s))pairInputs.set(s,{});return pairInputs.get(s)}};
function layer(){return {addTo(){return this},on(event,fn){this[event]=fn;return this},bindTooltip(){return this},setStyle(){return this},setOpacity(){return this}}}
const L={map:()=>({setView(){return this},fitBounds(){},removeLayer(){}}),layerGroup:layer,geoJSON:layer,rectangle:layer,tileLayer:layer,circleMarker:layer,polyline:layer,marker:layer,divIcon:x=>x,control:{scale:layer}};
const context={document,L,Plotly:{react:(id,traces,layout)=>plots[id]={traces,layout}},window:{},console};vm.createContext(context);vm.runInContext(scripts.slice(-2).join('\n'),context);
const run=code=>vm.runInContext(code,context);
assert.equal(run('selected.size'),1);
assert.equal(plots['timeline-chart'].traces.length,2);
assert.equal(plots['relationship-chart'].traces[0].x.length,744);
assert(plots['timeline-chart'].traces[0].y.some(v=>v<0));
assert.equal(run('stats([{x:1,y:2},{x:2,y:4},{x:3,y:6}]).r'),1);
assert.equal(run('stats([{x:1,y:6},{x:2,y:4},{x:3,y:2}]).r'),-1);
assert.equal(run('stats([{x:1,y:2},{x:1,y:4},{x:1,y:6}]).r'),null);
// Cross-check raw flow correlations against the earlier independent Python analysis.
const csv=fs.readFileSync(__dirname+'/../comparison/pair_summary.csv','utf8').trim().split(/\r?\n/).map(x=>x.split(',')),header=csv.shift();
for(const line of csv){const record=Object.fromEntries(header.map((h,i)=>[h,line[i]]));if(!run(`DATA.pairs.some(p=>p.sensor==='${record.SensorID}'&&p.station==='${record.station_id}')`))continue;
 for(const [q,col] of [['all','mean_pearson_all'],['80','mean_pearson_ge80']]){
 const r=run(`analysis(DATA.pairs.find(p=>p.sensor==='${record.SensorID}'&&p.station==='${record.station_id}'),'total_flow','${q}').r`);assert(Math.abs(r-Number(record[col]))<1e-10);
 }
 node('adjust').value='adjusted';const r=run(`analysis(DATA.pairs.find(p=>p.sensor==='${record.SensorID}'&&p.station==='${record.station_id}'),'total_flow','80').r`);assert(Math.abs(r-Number(record.mean_pearson_demeaned_ge80))<1e-10);node('adjust').value='raw';
}
node('compare').value='speed';node('compare').onchange();assert.equal(plots['timeline-chart'].traces.length,2);assert.equal(plots['relationship-chart'].traces[0].x[0],run('DATA.pairs[0].series.avg_speed[0]'));
node('compare').value='both';node('compare').onchange();assert.equal(plots['timeline-chart'].traces.length,3);assert(plots['relationship-chart'].layout.xaxis2.title.includes('speed'));
node('sensor-choice').value='AL80-0088';node('station-choice').value='408178';node('show-pair').onclick();node('quality').value='80';node('quality').onchange();assert.equal(plots['relationship-chart'].traces[0].x.length,264);assert(node('coverage-summary').innerHTML.includes('741 matched'));assert(node('coverage-summary').innerHTML.includes('264 hours'));
views[1].onclick();assert.equal(plots['timeline-chart'].traces[0].x.length,24);assert.equal(plots['relationship-chart'].traces[0].x.length,264,'Scatter never uses averaged clock-hour points');
views[2].onclick();assert.equal(plots['timeline-chart'].traces[0].x.length,24);node('adjust').value='adjusted';node('adjust').onchange();assert.equal(run("analysis(DATA.pairs[1],'total_flow','all').r"),null);
node('none').onclick();assert.equal(node('graphs').hidden,true);assert.equal(node('empty').hidden,false);
node('sensor-choice').value='AL80-0004';node('station-choice').value='400074';node('show-pair').onclick();views[0].onclick();assert.equal(plots['relationship-chart'].traces[0].x.length,0);
node('quality').value='all';node('adjust').value='raw';node('quality').onchange();assert.equal(plots['relationship-chart'].traces[0].x.length,744);
run("for(const s of DATA.sensors)for(const t of DATA.stations){const p=makePair(s.id,t.id);if(p.series.mean_bc.length!==744||!Number.isFinite(p.distance))throw Error('Invalid combination')}");
node('sensor-choice').value='AL80-0090';node('station-choice').value='404409';node('show-pair').onclick();assert.equal(plots['relationship-chart'].traces[0].x.length,59);assert.equal(plots['timeline-chart'].traces[0].y.filter(v=>v===null).length,685);
node('bcmetric').value='p95_bc';node('bcmetric').onchange();assert.deepEqual(plots['relationship-chart'].traces[0].y,run("analysis(DATA.pairs.find(p=>p.id==='AL80-0090_404409'),'total_flow','all').values.map(v=>v.y)"));
console.log('PASS: raw and adjusted correlations match prior independent analysis; flow/speed/both, trend statistics, sparse/missing data, filters, 3 time views, empty states, P95, and all 462 pair combinations. Browser rendering not tested.');
