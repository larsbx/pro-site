#!/usr/bin/env python3
"""Independent finite integer-word replay of the pinned PSC carrier schema."""
from collections import deque
import argparse
STATES=[
("0","0"),("01","10"),("010w2","w2001"),("011","110"),
("0110w2","w20011"),("0110w20","w200101"),
("0110w20w2","w20w20011"),("01110w20w2","w20w200111"),
("01110w20w20","w20w2001101"),("01110w20w210","w20w20011011"),
("1","1"),("1120","2011"),("11200","20011"),
("1120w200","200110w2"),("1120w2001","2001110w2"),
("1120w20w200","200110w20w2"),("1120w20w2001","2001110w20w2"),
("1120w20w20011","2001110w210w2"),
("1120w20w20w200","200110w20w20w2"),
("1120w20w20w2001","2001110w20w20w2"),
("1120w20w20w200101","2001110w20w210w20"),
("1120w20w20w20011","2001110w20w210w2"),
("12","21"),("120","201"),("1210","2011")]
ROWS={
1:"26 A 22",2:"26 A 24 P2 14",3:"26 A 23 A 22",
4:"26 A 23 A 24 P3 16",5:"26 A 23 A 24 P3 17",6:"26 A 23 A 24 P3 15 28 P3 16",
7:"26 A 23 A 23 A 24 P4 18 28 P4 19",8:"26 A 23 A 23 A 24 P4 18 28 P4 21",
9:"26 A 23 A 23 A 24 P4 18 28 P4 20 A 47",
11:"0 31",12:"0 32",13:"0 34 Q1 37 10",14:"0 33 A 49 Q2 39",
15:"0 34 Q1 37 3 Q1 37 10",16:"0 33 A 49 Q2 38 3 Q2 39",
17:"0 33 A 49 Q2 38 1 A 49 Q3 41",18:"0 34 Q1 37 3 Q1 37 3 Q1 37 10",
19:"0 33 A 49 Q2 38 3 Q2 38 3 Q2 39",
20:"0 33 A 49 Q2 38 3 Q2 38 1 A 49 Q3 42",
21:"0 33 A 49 Q2 38 3 Q2 38 1 A 49 Q3 41",
22:"0 27",23:"0 29",24:"0 30 A 47"}
def substitution(k):
 s={"0":"1","1":"0"+"1"*k+"2","2":"001"}
 return lambda w:"".join(s[a] for a in w)
def reduce_tracks(a,b):
 assert len(a)==len(b)
 d=[0]*3;start=0;parts=[]
 for i,(x,y) in enumerate(zip(a,b),1):
  d[int(x)]+=1;d[int(y)]-=1
  if not any(d):parts.append((a[start:i],b[start:i]));start=i
 assert start==len(a)
 return parts
def children(p,sub):return reduce_tracks(sub(p[0]),sub(p[1]))
def closure(k,expected):
 sub=substitution(k);seed=("01","10");seen={seed};queue=deque([seed]);rows={}
 while queue:
  p=queue.popleft()
  if p[0]==p[1]:
   assert len(p[0])==1;continue
  row=children(p,sub);rows[p]=row
  for child in row:
   if child not in seen:
    seen.add(child);queue.append(child)
    assert len(seen)<=expected,("carrier exceeded",k)
 assert len(seen)==expected
 assert all(c in seen for row in rows.values() for c in row)
 depths={p:0 for p in seen if p[0]==p[1]}
 while len(depths)<len(seen):
  new={p:1+min(depths[c] for c in row if c in depths) for p,row in rows.items() if p not in depths and any(c in depths for c in row)}
  assert new,("nonproductive carrier",k)
  depths.update(new)
 return seen,rows,depths
def uniform(k):
 base=[tuple(w.replace("w","1"*k) for w in p) for p in STATES]
 states=base+[(b,a) for a,b in base];sub=substitution(k)
 def expand(row):
  out=[]
  for t in row.split():
   if t=="A":out.extend([10]*(k-1))
   elif t[0] in "PQ":
    d=[10]*(k-2);out.extend((d+[11 if t[0]=="P" else 36])*(k-int(t[1:]))+d)
   else:out.append(int(t))
  return out
 for i,p in enumerate(states):
  assert reduce_tracks(*p)==[p],(k,i,"state")
  if p[0]==p[1]:continue
  ind=expand(ROWS[i%25])
  if i>=25:ind=[(j+25)%50 for j in ind]
  actual=children(p,sub)
  assert [states[j] for j in ind]==actual,(k,i,"ordered row")
  assert any(a==b for a,b in actual)
 seen,_,_=closure(k,48)
 assert seen<=set(states)
 row=expand(ROWS[1]);actual=children(states[1],sub)
 assert [states[j] for j in [row[1],row[0]]+row[2:]]!=actual
 assert [states[j] for j in row[:1]+row[2:]]!=actual
def main():
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument("--through",type=int,default=32);args=p.parse_args()
 assert args.through>=5
 print("k  reached  noncoincident  singleton  max_exit  max_word_length")
 for k,expected,depth in [(2,128,2),(3,60,1),(4,48,1)]:
  seen,rows,depths=closure(k,expected);assert max(depths.values())==depth
  print(k,len(seen),len(rows),len(seen)-len(rows),max(depths.values()),max(len(a) for a,b in seen))
 for k in range(5,args.through+1):uniform(k)
 print(f"Uniform 50-index schema: states, ordered rows, exits, closure and controls checked at k=5..{args.through}.")
 print("Finite replay only; the unbounded parameter theorem is the pinned Lean proof.")
if __name__=="__main__":main()
