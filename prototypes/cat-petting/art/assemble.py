import base64
b=open('/tmp/cat/body.js').read()
i=b.index('// ===== BACKDROP ====='); j=b.index('// ===== PAGE =====')
new=open('/tmp/cat/bg/backdrop.js').read()
for tok,f in (('__DAYFRONT__','hearth-day-front'),('__DAY__','hearth-day'),('__NIGHTFRONT__','hearth-night-front'),('__NIGHT__','hearth-night')):
  new=new.replace(tok,'data:image/png;base64,'+base64.b64encode(open(f'/tmp/cat/bg/{f}.png','rb').read()).decode())
open('/tmp/cat/body.js','w').write(b[:i]+new+b[j:])
