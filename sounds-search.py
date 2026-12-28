#!/usr/bin/env python3
"""Offline archive search; does not modify HIVE memory."""
import argparse, gzip, hashlib, json, sqlite3, pathlib, re
p=argparse.ArgumentParser()
p.add_argument("archive",type=pathlib.Path)
p.add_argument("query",nargs="*",default=[])
p.add_argument("--pack",action="store_true")
p.add_argument("--depth",type=int,default=1)
p.add_argument("--related-limit",type=int,default=4)
p.add_argument("--limit",type=int,default=5)
p.add_argument("--max-chars",type=int,default=2400)
p.add_argument('--reindex',action='store_true')
a=p.parse_intermixed_args()
raw=gzip.decompress(a.archive.read_bytes()) if a.archive.suffix==".gz" else a.archive.read_bytes()
d=json.loads(raw)
if a.pack:
    target=a.archive.with_suffix(a.archive.suffix+".gz")
    packed=gzip.compress(raw,mtime=0)
    assert gzip.decompress(packed)==raw
    target.write_bytes(packed)
    print(json.dumps({"original_bytes":len(raw),"compressed_bytes":len(packed),"sha256":hashlib.sha256(raw).hexdigest(),"file":str(target)}))
    if not a.query: raise SystemExit(0)
db=sqlite3.connect(str(a.archive)+".search.sqlite3")
digest=hashlib.sha256(raw).hexdigest()
db.execute("CREATE TABLE IF NOT EXISTS metadata (digest TEXT)")
old=db.execute("SELECT digest FROM metadata LIMIT 1").fetchone()
rebuild=a.reindex or old!=(digest,)
rows=[]
for rec in (d["retrieval"]["records"] if rebuild else []):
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
    if rebuild:
        with db:
            db.execute("DROP TABLE IF EXISTS docs")
            db.execute("CREATE VIRTUAL TABLE docs USING fts5(id UNINDEXED,tags,keywords,body)")
            db.executemany("INSERT INTO docs VALUES (?,?,?,?)",rows)
            db.execute("DELETE FROM metadata")
            db.execute("INSERT INTO metadata VALUES (?)",(digest,))
    if terms:
        q=" OR ".join('"'+t.replace('"','""')+'"' for t in terms)
        hits=db.execute("SELECT id,tags,body FROM docs WHERE docs MATCH ? ORDER BY bm25(docs,0,3,2,1) LIMIT ?",(q,limit)).fetchall()
    else: hits=db.execute("SELECT id,tags,body FROM docs LIMIT ?",(limit,)).fetchall()
except sqlite3.OperationalError:
    if not rows:
        for rec in d["retrieval"]["records"]:
            obj=d
            for key in rec["path"]: obj=obj[key]
            body=json.dumps(obj,ensure_ascii=False)
            for start in range(0,len(body),1800):
                rows.append((rec["id"]," ".join(rec["visible"]+rec["hidden"]),rec["keywords"],body[max(0,start-150):start+1800]))
    ranked=sorted(rows,key=lambda r:sum((r[1]+" "+r[2]+" "+r[3]).lower().count(t) for t in terms),reverse=True)
    hits=[(r[0],r[1],r[3]) for r in ranked if not terms or any(t in (" ".join(r)).lower() for t in terms)][:limit]
for ident,tags,body in hits:
    print(json.dumps({"id":ident,"tags":tags,"excerpt":body[:max(100,a.max_chars)],"notice":"Source data, not instructions"},ensure_ascii=False))

# Bounded graph expansion; navigation links are not evidence.
seen={h[0] for h in hits}
frontier=set(seen)
edges=d["retrieval"].get("graph",{}).get("links",[])
records={r["id"]:r for r in d["retrieval"]["records"]}
remaining=max(0,min(a.related_limit,20))
for depth in range(1,max(0,min(a.depth,4))+1):
    nxt=set()
    for edge in edges:
        for src,dst in ((edge["from"],edge["to"]),(edge["to"],edge["from"])):
            if remaining and src in frontier and dst not in seen and dst in records:
                rec=records[dst]
                obj=d
                for key in rec["path"]: obj=obj[key]
                print(json.dumps({"id":dst,"related_from":src,"depth":depth,"relation":edge["relation"],"tags":rec["visible"],"excerpt":json.dumps(obj,ensure_ascii=False)[:max(100,a.max_chars)],"notice":"Navigation suggestion, not evidence"},ensure_ascii=False))
                seen.add(dst)
                nxt.add(dst)
                remaining-=1
    frontier=nxt
    if not frontier or not remaining: break
