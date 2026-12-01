"""Rebuild the compact ZIP evidence from the exact recovered FIN R23 archive."""
import argparse, base64, csv, gzip, hashlib, io, json, zipfile
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('archive',type=Path);a=p.parse_args()
with zipfile.ZipFile(a.archive) as z: raw=z.read('SIGNAL_R23/outputs/R23_COMMERCIAL_CANDIDATES.csv.gz')
blob=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest();assert blob=='78ea4be2c31795738a4e44b17dd8d66e8984b23e'
market=json.load(gzip.open('src/data/commercial/market-input.json.gz'))
programs={'rsi-att-air':('att-air',1),'clearlink-starlink':('starlink',2),'pv-verizon':('verizon-5g-home',4)}
mask=bytearray(100000)
for row in csv.DictReader(io.StringIO(gzip.decompress(raw).decode('utf-8-sig'))):
 z=row['zip'];p=programs.get(row['program_id'])
 if p and z in market['zip'] and len(z)==5 and z.isdigit(): mask[int(z)]|=p[1]
counts={name:sum(bool(b&bit) for b in mask) for name,bit in programs.values()}
assert counts=={'att-air':27173,'starlink':32742,'verizon-5g-home':1171},counts
out={'schema':1,'sourceGitBlob':blob,'sourcePeriod':'2025-12-31','sourceArchiveDate':'2026-10-30','counts':counts,'encoding':'gzip-base64-100000-byte-bitmask','masks':base64.b64encode(gzip.compress(mask,mtime=0)).decode()}
Path('src/data/commercial/supplemental-zip-evidence.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
