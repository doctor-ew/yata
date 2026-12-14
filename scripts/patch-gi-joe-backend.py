"""Narrow, reproducible Wikipedia citation overlay on the preserved live backend zip."""
import copy,io,zipfile,pathlib,json,hashlib
source=pathlib.Path('/tmp/yata-gi-joe-backend/original.zip');z=zipfile.ZipFile(source);name='dist/src/episodeRetrieval.js';s=z.read(name).decode()
old=r'''item.provider !== "TVmaze" || item.license !== "CC BY-SA" || !text(item.sourceUrl, 500) || !/^https:\/\/www\.tvmaze\.com\/episodes\/\d+(?:\/[^\s<>]*)?$/.test(item.sourceUrl)'''
new=r'''!((item.provider === "TVmaze" && item.license === "CC BY-SA" && /^https:\/\/www\.tvmaze\.com\/episodes\/\d+(?:\/[^\s<>]*)?$/.test(item.sourceUrl)) || (item.provider === "Wikipedia" && item.license === "CC BY-SA 4.0" && item.showId === "gi-joe" && /^https:\/\/en\.wikipedia\.org\/w\/index\.php\?title=List_of_G\.I\._Joe:_A_Real_American_Hero_episodes&oldid=[1-9][0-9]*#ep[1-9][0-9]*$/.test(item.sourceUrl))) || !text(item.sourceUrl, 500)'''
assert s.count(old)==1,'Backend source differs from reviewed preimage';s=s.replace(old,new)
out=pathlib.Path('/tmp/yata-gi-joe-backend/patched.zip')
with zipfile.ZipFile(out,'w') as dest:
 for item in z.infolist():dest.writestr(copy.copy(item),s.encode() if item.filename==name else z.read(item.filename))
p=pathlib.Path('/tmp/yata-gi-joe-backend/patched.cjs');p.write_text(s)
with zipfile.ZipFile(out) as after:
 assert all(after.read(n)==z.read(n) for n in z.namelist() if n!=name)
print(json.dumps({'changedEntries':[name],'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}))
