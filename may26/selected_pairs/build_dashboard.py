"""Build a self-contained May dashboard. Run with a Python environment containing Plotly.
Reads existing comparison outputs; never rewrites source data or existing comparisons.
"""
from pathlib import Path
import csv, json, hashlib, math
from datetime import datetime, timedelta
from plotly.offline import get_plotlyjs

HERE = Path(__file__).resolve().parent
MAY = HERE.parent
ASSETS = MAY / 'comparison/map_assets'
SELECTION = [
 ('AL80-0025','404409','Core nearby pair', '398 m to the westbound I-80 detector between Redwood Road and Tennessee Street; 744 overlapping hours meet the observation threshold. Nearby road geometry remains visible for review.'),
 ('AL80-0088','408178','Core nearby pair', '342 m to the eastbound I-80 detector named WB 780; 264 eligible overlapping hours. The I-780 interchange is nearby, so this is not an isolated I-80 exposure location.'),
 ('AL80-0028','408178','Farther-distance comparison', '881 m to the same detector used by AL80-0088; 264 eligible hours. Included to compare two sensor locations against identical traffic, not as an independent station replicate. Other roads may contribute.')]

def read(path):
 with path.open() as f: return list(csv.DictReader(f))

def main():
 paths=[MAY/'comparison/paired_hourly.csv',MAY/'comparison/pair_summary.csv',ASSETS/'routes.geojson', MAY.parent/'traffic_data/may26/i80_bc_area_ml/i80_bc_area_ml_hourly.csv']
 hashes={str(p.relative_to(MAY.parent)):hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
 rows=read(paths[0]); summary=read(paths[1]); routes=json.loads(paths[2].read_text())
 rule={(r['SensorID'],r['station_id']) for r in summary if float(r['distance_km'])<=1 and int(r['hours_observed_ge80'])>=100}
 assert rule=={(s,t) for s,t,_,_ in SELECTION}
 fields=['mean_bc','p95_bc','total_flow','avg_speed','percent_observed','reading_count','unique_minutes']
 hours=[(datetime(2026,5,1)+timedelta(hours=i)).strftime('%Y-%m-%d %H:%M') for i in range(744)]
 pairs=[]
 for sensor,station,tier,reason in SELECTION:
  rs=[r for r in rows if r['SensorID']==sensor and r['station_id']==station]
  sm=next(r for r in summary if r['SensorID']==sensor and r['station_id']==station)
  byhour={r['hour_california'][:13].replace('T',' ')+':00':r for r in rs}
  assert len(byhour)==len(rs)==int(sm['matched_hours'])
  series={f:[float(byhour[h][f]) if h in byhour and byhour[h][f] else None for h in hours] for f in fields}
  assert sum(v is not None and v>=80 for v in series['percent_observed'])==int(sm['hours_observed_ge80'])
  assert all(v is None or math.isfinite(v) for vs in series.values() for v in vs)
  p=dict(id=sensor+'_'+station,sensor=sensor,station=station,direction=rs[0]['direction'],tier=tier,reason=reason,
   distance=float(sm['distance_km']),matched=len(rs),eligible=int(sm['hours_observed_ge80']),
   location=[float(rs[0]['latitude']),float(rs[0]['longitude'])],stationLocation=[float(rs[0]['station_latitude']),float(rs[0]['station_longitude'])],
   stationName=rs[0]['station_name'],series=series,speedHours=sum(v is not None for v in series['avg_speed']))
  pairs.append(p)
 # Deduplicate the two original directional matches before exposing sensor series.
 sensors=[]
 for sensor in sorted({r['SensorID'] for r in rows}):
  rs=[r for r in rows if r['SensorID']==sensor]
  byhour={}
  for r in rs:
   h=r['hour_california'][:13].replace('T',' ')+':00'
   if h in byhour:
    assert all(r[f]==byhour[h][f] for f in ['mean_bc','p95_bc','reading_count','unique_minutes'])
   byhour[h]=r
  sensors.append(dict(id=sensor,location=[float(rs[0]['latitude']),float(rs[0]['longitude'])],series={f:[float(byhour[h][f]) if h in byhour and byhour[h][f] else None for h in hours] for f in ['mean_bc','p95_bc','reading_count','unique_minutes']}))
 traffic=read(paths[3]);stations=[]
 for station in sorted({r['station_id'] for r in traffic}):
  rs=[r for r in traffic if r['station_id']==station]
  byhour={r['hour_california'][:13].replace('T',' ')+':00':r for r in rs}
  assert len(byhour)==len(rs)==744
  stations.append(dict(id=station,direction=rs[0]['direction'],name=rs[0]['station_name'],location=[float(rs[0]['latitude']),float(rs[0]['longitude'])],series={f:[float(byhour[h][f]) if h in byhour and byhour[h][f] else None for h in hours] for f in ['total_flow','avg_speed','percent_observed']}))
 assert len(sensors)==22 and len(stations)==21
 data=dict(hours=hours,pairs=pairs,sensors=sensors,stations=stations,routes=routes)
 template=(HERE/'dashboard_template.html').read_text()
 for key,value in [('LEAFLET_CSS',(ASSETS/'leaflet.css').read_text()),('LEAFLET_JS',(ASSETS/'leaflet.js').read_text()),('PLOTLY_JS',get_plotlyjs()),('DATA',json.dumps(data,allow_nan=False).replace('</','<\\/'))]:
  template=template.replace('/*'+key+'*/',value)
 assert '/*DATA*/' not in template
 (HERE/'dashboard.html').write_text(template)
 (HERE/'selection_audit.json').write_text(json.dumps(dict(rule='User may pair any of the 22 May sensors with any of the 21 existing I-80 study-area stations. Original proximity shortlist remains the default only.',inputs=hashes,pairs=[{k:v for k,v in p.items() if k!='series'} for p in pairs]),indent=2)+'\n')
 assert hashes=={str(p.relative_to(MAY.parent)):hashlib.sha256(p.read_bytes()).hexdigest() for p in paths}
 print(json.dumps([{k:p[k] for k in ['sensor','station','matched','eligible','speedHours']} for p in pairs],indent=2))
 print('Built',HERE/'dashboard.html')

if __name__=='__main__': main()
