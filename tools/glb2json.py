"""Converte .glb (glTF binário) em .gltf.json (glTF JSON com o buffer embutido em base64).

Por quê: a hospedagem de artefatos do Claude não serve .glb, mas serve .json.
O GLTFLoader do Three.js lê os dois formatos do mesmo jeito.

Uso:
    python tools/glb2json.py jogo-samurai-3d/assets                 # ilha, montanha, samurai
    python tools/glb2json.py jogo-samurai-3d/assets guerreira       # só os nomes indicados
Gera <nome>.gltf.json ao lado de <nome>.glb.
"""
import base64, json, struct, sys, pathlib

def convert(src, dst):
    data = pathlib.Path(src).read_bytes()
    magic, version, length = struct.unpack_from('<4sII', data, 0)
    assert magic == b'glTF', src
    off = 12
    js, binc = None, b''
    while off < length:
        clen, ctype = struct.unpack_from('<I4s', data, off)
        chunk = data[off + 8: off + 8 + clen]
        if ctype == b'JSON':
            js = json.loads(chunk.decode('utf-8'))
        elif ctype == b'BIN\x00':
            binc = chunk
        off += 8 + clen
    if js.get('buffers'):
        js['buffers'][0]['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(binc).decode('ascii')
    pathlib.Path(dst).write_text(json.dumps(js, separators=(',', ':')), encoding='utf-8')
    print(dst, pathlib.Path(dst).stat().st_size // 1024, 'KB')

folder = pathlib.Path(sys.argv[1])
names = sys.argv[2:] or ['ilha', 'montanha', 'samurai']
for name in names:
    convert(folder / f'{name}.glb', folder / f'{name}.gltf.json')
