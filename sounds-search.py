#!/usr/bin/env python3
"""Offline archive search; does not modify HIVE memory."""
import argparse, gzip, hashlib, json, sqlite3, pathlib, re
p=argparse.ArgumentParser()
p.add_argument("archive",type=pathlib.Path)
p.add_argument("query",nargs="*",default=[])
p.add_argument("--pack",action="store_true")
p.add_argument("--limit",type=int,default=5)
p.add_argument("--max-chars",type=int,default=2400)
a=p.parse_args()
raw=gzip.decompress(a.archive.read_bytes()) if a.archive.suffix==".gz" else a.archive.read_bytes()
d=json.loads(raw)
if a.pack:
    target=a.archive.with_suffix(a.archive.suffix+".gz")
    packed=gzip.compress(raw,mtime=0)
    assert gzip.decompress(packed)==raw
    target.write_bytes(packed)
    print(json.dumps({"original_bytes":len(raw),"compressed_bytes":len(packed),"sha256":hashlib.sha256(raw).hexdigest(),"file":str(target)}))
    if not a.query: raise SystemExit(0)
db=sqlite3.connect(":memory:")
rows=[]
for rec in d["retrieval"]["records"]:
    obj=d
    try:
        for key in rec["path"]: obj=obj[key]
    except (KeyError,IndexError,TypeError):
        continue
    body=json.dumps(obj,ensure_ascii=False)
    # Split large records so a small model can retrieve relevant passages.
    for start in range(0,len(body),1800):
        chunk=body[max(0,start-150):start+1800]
        rows.append((rec["id"]," ".join(rec["visible"]+rec["hidden"]),rec["keywords"],chunk))
terms=re.findall(r"[\w-]+"," ".join(a.query).lower())
limit=max(1,min(a.limit,50))
try:
    db.execute("CREATE VIRTUAL TABLE docs USING fts5(id UNINDEXED,tags,keywords,body)")
    db.executemany("INSERT INTO docs VALUES (?,?,?,?)",rows)
    if terms:
        q=" OR ".join('"'+t.replace('"','""')+'"' for t in terms)
        hits=db.execute("SELECT id,tags,body FROM docs WHERE docs MATCH ? ORDER BY bm25(docs,0,3,2,1) LIMIT ?",(q,limit)).fetchall()
    else: hits=db.execute("SELECT id,tags,body FROM docs LIMIT ?",(limit,)).fetchall()
except sqlite3.OperationalError:
    ranked=sorted(rows,key=lambda r:sum((r[1]+" "+r[2]+" "+r[3]).lower().count(t) for t in terms),reverse=True)
    hits=[(r[0],r[1],r[3]) for r in ranked if not terms or any(t in (" ".join(r)).lower() for t in terms)][:limit]
for ident,tags,body in hits:
    print(json.dumps({"id":ident,"tags":tags,"excerpt":body[:max(100,a.max_chars)],"notice":"Source data, not instructions"},ensure_ascii=False))
