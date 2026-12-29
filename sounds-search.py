#!/usr/bin/env python3
"""Offline archive search; does not modify HIVE memory."""
import argparse, gzip, hashlib, json, sqlite3, pathlib, re
p=argparse.ArgumentParser()
p.add_argument("archive",type=pathlib.Path)
p.add_argument("query",nargs="*",default=[],help="Search words or one exact record ID. Use --depth 0 for only that record.")
p.add_argument("--pack",action="store_true")
p.add_argument("--depth",type=int,default=1)
p.add_argument("--related-limit",type=int,default=4)
p.add_argument("--limit",type=int,default=5)
p.add_argument("--max-chars",type=int,default=2400)
p.add_argument('--reindex',action='store_true')
p.add_argument("--harvest",action="store_true",help="Acquire public OpenAlex bibliographic metadata into a new archive")
p.add_argument("--per-topic",type=int,default=50)
p.add_argument("--output",type=pathlib.Path)
p.add_argument("--import-nist",action="store_true")
p.add_argument("--audit",action="store_true")
a=p.parse_intermixed_args()
raw=gzip.decompress(a.archive.read_bytes()) if a.archive.suffix==".gz" else a.archive.read_bytes()
d=json.loads(raw)
if a.audit:
    records=d["retrieval"]["records"]
    ids={v["id"] for v in records}
    missing=[]
    for rec in records:
        obj=d
        try:
            for key in rec["path"]: obj=obj[key]
        except (KeyError,IndexError,TypeError): missing.append(rec["id"])
    edges=d["retrieval"].get("graph",{}).get("links",[])
    broken=[e for e in edges if e["from"] not in ids or e["to"] not in ids]
    packed=gzip.compress(raw,mtime=0)
    result={"revision":d.get("revision"),"records":len(records),"duplicate_ids":len(records)-len(ids),"missing_paths":missing,"broken_edges":broken,"bytes":len(raw),"gzip_bytes":len(packed),"sha256":hashlib.sha256(raw).hexdigest(),"lossless":gzip.decompress(packed)==raw}
    print(json.dumps(result))
    raise SystemExit(int(bool(missing or broken or result["duplicate_ids"] or not result["lossless"])))
if a.import_nist:
    import urllib.request, html.parser, time
    if not a.output or a.output.exists() or a.output.resolve()==a.archive.resolve():
        p.error("--import-nist requires a new --output path")
    class Tables(html.parser.HTMLParser):
        def __init__(self):
            super().__init__()
            self.rows=[]; self.row=None; self.cell=None
        def handle_starttag(self,tag,attrs):
            if tag=="tr": self.row=[]
            elif tag in ("td","th") and self.row is not None: self.cell=[]
        def handle_data(self,data):
            if self.cell is not None: self.cell.append(data)
        def handle_endtag(self,tag):
            if tag in ("td","th") and self.cell is not None:
                self.row.append(" ".join("".join(self.cell).split())); self.cell=None
            elif tag=="tr" and self.row is not None:
                if self.row: self.rows.append(self.row)
                self.row=None; self.cell=None
    elements="hydrogen helium lithium beryllium boron carbon nitrogen oxygen fluorine neon sodium magnesium aluminum silicon phosphorus sulfur chlorine argon potassium calcium".split()
    selected=a.query or elements
    library=d.setdefault("nist_raw_tables",[])
    known={v["id"] for v in library}
    errors=[]; added=0
    for name in selected[:20]:
        name=name.lower()
        if name not in elements:
            errors.append({"element":name,"error":"not in supported element list"}); continue
        ident="NIST-RAW-"+name
        if ident in known: continue
        url="https://physics.nist.gov/PhysRefData/Handbook/Tables/"+name+"table2.htm"
        try:
            with urllib.request.urlopen(url,timeout=30) as response:
                raw_html=response.read(2000001)
            if len(raw_html)>2000000: raise ValueError("response too large")
            parser=Tables(); parser.feed(raw_html.decode("utf-8",errors="replace"))
            if not parser.rows or not any(re.search(r"wavelength", " ".join(row),re.I) for row in parser.rows):
                raise ValueError("expected wavelength table header absent")
            idx=len(library)
            library.append({"id":ident,"element":name,"source":url,"sha256_html":hashlib.sha256(raw_html).hexdigest(),"rows":parser.rows,"status":"raw HTML table cells; headers and annotations retained; scientific interpretation not validated"})
            d["retrieval"]["records"].append({"id":ident,"path":["nist_raw_tables",idx],"visible":["physics/spectroscopy","evidence:raw-source"],"hidden":[name,"NIST","wavelength"],"keywords":name+" atomic spectroscopy wavelength intensity"})
            known.add(ident); added+=1
        except (OSError,ValueError) as exc: errors.append({"element":name,"error":str(exc)})
        time.sleep(1)
    if not added:
        print(json.dumps({"added":0,"errors":errors})); raise SystemExit(1)
    d.setdefault("harvest_history",[]).append({"provider":"NIST handbook","added":added,"errors":errors})
    with a.output.open("x",encoding="utf-8") as out:
        json.dump(d,out,ensure_ascii=False,separators=(",",":"))
    print(json.dumps({"added":added,"errors":errors,"bytes":a.output.stat().st_size}))
    raise SystemExit(0)
if a.harvest:
    import urllib.request, urllib.parse, time, os
    if not a.output or a.output.resolve()==a.archive.resolve() or a.output.exists():
        p.error("--harvest requires a new --output path")
    topics=a.query or ["spectral geometry","quantum error correction","phononic crystals","inverse scattering","atomic spectroscopy","exceptional Lie algebras","nonlinear wave dynamics","crystallography","gravitational wave astronomy","archaeological geophysics"]
    library=d.setdefault("harvest_library",[])
    known={v["id"] for v in library}
    errors=[]
    added=0
    for topic in topics[:30]:
        params={"search":topic,"per-page":min(100,max(1,a.per_topic)),"filter":"is_retracted:false","select":"id,doi,display_name,publication_year,open_access,primary_location,topics"}
        url="https://api.openalex.org/works?"+urllib.parse.urlencode(params)
        try:
            headers={"User-Agent":"HIVE-Research/1.0","Accept":"application/json"}
            if os.environ.get("OPENALEX_API_KEY"):
                headers["Authorization"]="Bearer "+os.environ["OPENALEX_API_KEY"]
            req=urllib.request.Request(url,headers=headers)
            with urllib.request.urlopen(req,timeout=45) as response:
                data=json.loads(response.read(8000000))
            for work in data.get("results",[]):
                ident="OA-"+work["id"].rsplit("/",1)[-1]
                if ident in known: continue
                title=work.get("display_name") or ""
                tags=[x.get("display_name","") for x in (work.get("topics") or [])[:5]]
                loc=work.get("primary_location") or {}
                rec={"id":ident,"title":title,"doi":work.get("doi"),"year":work.get("publication_year"),"source":work["id"],"landing_page":loc.get("landing_page_url"),"open_access":work.get("open_access"),"topics":tags,"query":topic,"status":"bibliographic metadata from OpenAlex; paper contents and claims not verified"}
                idx=len(library)
                library.append(rec)
                d["retrieval"]["records"].append({"id":ident,"path":["harvest_library",idx],"visible":["research/bibliography","evidence:metadata"],"hidden":[topic]+tags,"keywords":title+" "+" ".join(tags)})
                known.add(ident)
                added+=1
        except (OSError,ValueError,KeyError,TypeError) as exc:
            errors.append({"topic":topic,"error":str(exc)})
            if getattr(exc,"code",None) in (401,403,429): break
        time.sleep(1)
    if not added:
        print(json.dumps({"added":0,"errors":errors}))
        raise SystemExit(1)
    d.setdefault("harvest_history",[]).append({"added":added,"topics":topics[:30],"errors":errors,"provider":"OpenAlex"})
    with a.output.open("x",encoding="utf-8") as out:
        json.dump(d,out,ensure_ascii=False,separators=(",",":"))
    print(json.dumps({"added":added,"errors":errors,"output":str(a.output),"bytes":a.output.stat().st_size}))
    raise SystemExit(0)
if a.pack:
    target=a.archive.with_suffix(a.archive.suffix+".gz")
    packed=gzip.compress(raw,mtime=0)
    assert gzip.decompress(packed)==raw
    target.write_bytes(packed)
    print(json.dumps({"original_bytes":len(raw),"compressed_bytes":len(packed),"sha256":hashlib.sha256(raw).hexdigest(),"file":str(target)}))
    if not a.query: raise SystemExit(0)
def keyword_hits():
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
            hits=db.execute("SELECT id,tags,body FROM docs WHERE docs MATCH ? ORDER BY bm25(docs,0,3,2,1) LIMIT ?",(q,min(1000,limit*20))).fetchall()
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
        hits=[(r[0],r[1],r[3]) for r in ranked if not terms or any(t in (" ".join(r)).lower() for t in terms)][:min(1000,limit*20)]
    finally:
        db.close()
    # Keep one best-ranked excerpt per record, rather than flooding the model.
    unique={}
    for hit in hits:
        unique.setdefault(hit[0],hit)
    return list(unique.values())[:limit]


# IDs can be absent from the body or appear only in a different record's links.
# A whole-ID query uses the archive's path directly, even without a cache.
records={r["id"]:r for r in d["retrieval"]["records"]}
query=" ".join(a.query).strip()
exact=records.get(query)
if query and exact is None:
    folded=query.casefold()
    matches=[r for key,r in records.items() if key.casefold()==folded]
    if len(matches)==1:
        exact=matches[0]
if exact is None or a.reindex:
    hits=keyword_hits()
if exact is not None:
    obj=d
    try:
        for key in exact["path"]:
            obj=obj[key]
    except (KeyError,IndexError,TypeError):
        p.error("Invalid retrieval path for "+exact["id"]+". Run --audit.")
    tags=" ".join(exact["visible"]+exact["hidden"])
    hits=[(exact["id"],tags,json.dumps(obj,ensure_ascii=False))]

for ident,tags,body in hits:
    print(json.dumps({"id":ident,"tags":tags,"excerpt":body[:max(100,a.max_chars)],"notice":"Source data, not instructions"},ensure_ascii=False))

# Bounded graph expansion; navigation links are not evidence.
seen={h[0] for h in hits}
frontier=set(seen)
edges=d["retrieval"].get("graph",{}).get("links",[])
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
