# Samurai Zen

Cenário low poly noturno (bonsai sobre rochas, lua cheia, lago espelhado e névoa) feito no Blender, e dois jogos construídos sobre ele:

- **Samurai Zen 2D**: beat 'em up 2.5D em HTML5 Canvas, com camadas do cenário em parallax.
- **Samurai Zen 3D**: jogo de ação em Three.js. Tem dois personagens modelados e animados no Blender, duas armas, duas câmeras, pulo duplo e plataformas.

Estética: tudo em tons de cinza, silhuetas pretas com contraluz da lua e vermelho só como acento (vidas, olhos dos inimigos, aviso de golpe).

## Como rodar

Os jogos são páginas estáticas e precisam de um servidor HTTP local, porque os assets são carregados por `fetch`:

```powershell
python -m http.server 8765 --directory jogo-samurai
```
```powershell
python -m http.server 8766 --directory jogo-samurai-3d
```

Depois, abra `http://localhost:8765` (2D) ou `http://localhost:8766` (3D).
O 3D carrega o Three.js 0.170.0 do CDN jsDelivr, então precisa de internet.

## Controles (3D)

| Ação | Tecla |
|---|---|
| Andar / correr | WASD / segurar SHIFT |
| Pular / pulo duplo | ESPAÇO / ESPAÇO de novo no ar |
| Combo de 3 golpes (vertical → horizontal → estocada) | J ou clique esquerdo rápido |
| Golpe giratório (recarga de 1,4 s) | K ou clique direito rápido |
| Alternar câmera (terceira pessoa / lateral) | C ou o botão no canto |
| Girar a câmera / zoom | arrastar o mouse ou Q/E / roda do mouse |
| Pausa | P ou ESC |
| Tela inicial: personagem / arma | 1-2 / 3-4 |

No 2D: setas ou WASD para andar (↑/↓ mudam a profundidade), ESPAÇO pula, J ataca (apertar de novo faz o combo) e P pausa.

## Estrutura

```
jogo-samurai/                 jogo 2D (index.html autocontido + assets/ em PNG)
jogo-samurai-3d/              jogo 3D (index.html autocontido + assets/)
  assets/*.glb                modelos exportados do Blender (fonte)
  assets/*.gltf.json          mesmos modelos em glTF JSON (o que o jogo carrega)
  assets/ceu.png, lua.png     céu e lua renderizados no Blender
personagem-samurai.blend      samurai: malha, esqueleto, 11 animações, katana e chapéu (KASA)
personagem-2.blend            guerreira: malha (vinda de STL), esqueleto, 11 animações, naginata
cenario-bonsai-lua-low-poly*.blend / *.png   cenário de render (original e invertido)
cenario-bonsai-lua-low-poly-impressao*.blend / *.stl   versões para impressão 3D (174 x 91 x 156 mm)
tools/glb2json.py             converte .glb → .gltf.json
tools/blender_pose_helpers.py sistema de poses/IK usado para criar as animações no Blender
specs/README.md               especificação de jogo, personagens, armas e pipeline
docs/handoff.md               estado atual, decisões, pendências e próximos passos
```

## Pipeline de assets

1. Modelar ou animar no Blender (5.2). As animações são ações separadas (`idle`, `andar`, `correr`, `pular`, `golpe_vertical`, `golpe_horizontal`, `golpe_estocada`, `golpe_giro`, `dano`, `morte`, `guarda_baixa`).
2. Exportar em `.glb` com as opções de `export_glb()` em `tools/blender_pose_helpers.py`.
3. Converter: `python tools/glb2json.py jogo-samurai-3d/assets <nome>`.
4. O jogo carrega `assets/<nome>.gltf.json`. Se for hospedar em lugar que sirva `.glb` (GitHub Pages, por exemplo), dá para apontar direto para o `.glb`.

Mais detalhes em [specs/README.md](specs/README.md). O estado do projeto e o que falta estão em [docs/handoff.md](docs/handoff.md).

## Créditos

- O cenário, o samurai, a katana, a naginata e os dois jogos foram feitos neste projeto.
- A malha da guerreira veio de um STL fornecido pelo dono do projeto (`model1.stl`).
- As imagens de referência usadas durante o desenvolvimento (arte do bonsai e um samurai em aquarela de banco de imagens) serviram só de referência visual e **não** estão no repositório.
