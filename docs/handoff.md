# Handoff — Samurai Zen

Documento para quem vai continuar o projeto, em outra conta ou outro repositório, sem acesso ao histórico da conversa original.
Última atualização: 02/12/2026.

---

## 1. Estado atual (o que está pronto)

| Entrega | Situação | Onde |
|---|---|---|
| Cenário de render low poly (bonsai, lua, lago, névoa) | pronto | `cenario-bonsai-lua-low-poly.blend` + `.png` |
| Versão invertida com cubo flutuante animado (giro horário em loop de 240 quadros) | pronta (vídeo MP4 **não** renderizado) | `cenario-bonsai-lua-low-poly-invertido.blend` + `.png` |
| Versões do bonsai para impressão 3D (normal e invertida) | prontas: STL fechado, 174×91×156 mm, base plana | `cenario-bonsai-lua-low-poly-impressao*.stl` |
| Jogo 2D (Canvas) | jogável | `jogo-samurai/` |
| Jogo 3D (Three.js) | jogável | `jogo-samurai-3d/` |
| Samurai: modelo, esqueleto e 11 animações | pronto | `personagem-samurai.blend` |
| Guerreira: malha vinda de STL, esqueleto, 11 animações, naginata | pronta | `personagem-2.blend` |

**Jogo 3D hoje:**
- Dois personagens e duas armas (qualquer combinação), escolhidos na tela inicial.
- Combo de 3 golpes, golpe giratório, corrida e pulo duplo.
- Subir nas pedras, nas copas do bonsai e nos cubos (que carregam o personagem).
- Inimigos que pulam atrás do jogador.
- Câmeras em terceira pessoa e lateral, as duas giráveis pelo mouse, com zoom.
- Ondas de inimigos e pontuação.

Os detalhes de comportamento e os valores numéricos estão em `specs/README.md`.

---

## 2. Ambiente usado

- **Blender 5.2.2 LTS.** Os modelos e as animações foram feitos por script, via um MCP de Blender, mas tudo está salvo nos `.blend` e não depende do MCP.
- **Python 3.13**, para o servidor local e `tools/glb2json.py`.
- **Three.js 0.170.0**, via import map do jsDelivr: `three/build/three.module.js`, `GLTFLoader`, `Reflector` e `SkeletonUtils`.
- **Sem build:** cada jogo é um `index.html` autocontido com CSS e JS inline.

### Publicação anterior (não transfere de conta)
O projeto se chamava "Samurai da Lua" e passou a se chamar **Samurai Zen**. As duas versões foram publicadas como artefatos **privados** do Claude, ainda com o nome antigo ("Samurai da Lua 2D" e "Samurai da Lua 3D"). Esses links pertencem à conta original e **não** funcionam em outra conta. Para publicar de novo:
- **GitHub Pages ou qualquer hospedagem estática:** sobe as pastas como estão. Lá dá para carregar os `.glb` direto: troque `assets/*.gltf.json` por `assets/*.glb` no `index.html` e apague os `.gltf.json`.
- **Artefato do Claude:** precisa dos `.gltf.json`, porque esse tipo de hospedagem não aceita `.glb`.

---

## 3. Decisões tomadas (e por quê)

1. **Three.js em vez de Godot ou Unity:** é o mais leve, roda num link sem instalar nada e reaproveita o low poly do Blender via glTF.
2. **Personagens em silhueta preta com contraluz no shader:** é a estética pedida. Sem o contraluz, o preto some na água escura.
3. **Animações geradas por script com IK** (`tools/blender_pose_helpers.py`): permite criar ou ajustar golpes descrevendo só quadril, pés, empunhadura e direção da arma.
4. **Armas encaixáveis no osso `katana`:** a malha da arma é convertida para o espaço do osso na carga. Por isso qualquer personagem usa qualquer arma.
5. **Terreno por grade de alturas em várias camadas:** é bem mais barato que raycast por quadro contra 19 mil triângulos, e permite andar sob a copa e pousar em cima dela.
6. **A guerreira segura a arma com uma mão** parada, andando e correndo: com as duas mãos para frente, as mangas grandes do quimono afundavam no corpo.
7. **Duas pastas de jogo separadas** (`jogo-samurai` = 2D, `jogo-samurai-3d` = 3D), para preservar as duas versões.
8. **Assets em `.gltf.json` além do `.glb`:** veja o item 2.

---

## 4. Limitações e problemas conhecidos

- **Animações por personagem, não por arma:** a guerreira com katana usa as poses da naginata (segura de pé ao lado do corpo), e o samurai com naginata usa as poses de katana (mãos juntas). Funciona, mas não é ideal. Veja o próximo passo 1.
- **Inimigos:** todos são o mesmo ronin com katana, 1 de vida, sem variação.
- **Terreno:** só a ilha da arena tem colisão. As outras 4 ilhas são decorativas, fora da arena de raio 32 m.
- **Pernas da guerreira:** ficam escondidas no quimono, então andar e correr deformam a saia de leve. Em golpes amplos as mangas esticam.
- **Malha da guerreira:** o STL veio com 1 aresta não-manifold, e o exportador avisa "Mesh is not valid". O jogo carrega normalmente.
- **HUD:** é reescrito a cada quadro (`innerHTML`), sem impacto perceptível, mas dá para otimizar.
- **Faltando:** som, controles de toque (celular), salvamento de recorde e menu de opções.
- **Jogo 2D:** está congelado como versão "2D". As mudanças recentes (personagens, armas, plataformas) só existem no 3D.
- **Vídeo do cubo girando:** só a animação está no `.blend` invertido, o MP4 não foi renderizado.

---

## 5. Próximos passos sugeridos

1. **Animações por arma:** criar um conjunto `naginata_*` para o samurai e `katana_*` para a guerreira com `tools/blender_pose_helpers.py`, e escolher o clipe por personagem + arma no `Fighter`.
2. **Variedade de inimigos:** um ronin pesado com 2 de vida e golpe lento, um arqueiro de longe e um chefe a cada 5 ondas, usando a guerreira com chapéu como base.
3. **Som:** ambiente de água e vento, lâmina cortando e golpes acertando (Web Audio, iniciado no primeiro clique).
4. **Celular:** joystick virtual mais botões de atacar e pular.
5. **Colisão nas outras ilhas e uma arena maior,** ou fases ligadas por cubos.
6. **Defesa (parry) e esquiva** com janela curta, aproveitando o aviso vermelho dos inimigos.
7. **Recorde salvo** em `localStorage`, dentro de `try/catch`.
8. **Repositório:** usar Git LFS para `*.blend`, `*.stl`, `*.glb` e `*.png` grandes. Há um `.gitignore` que já ignora os backups `*.blend1`.

---

## 6. Como recriar ou ajustar animações

No Blender, com `personagem-samurai.blend` (rig `SAMURAI_RIG`) ou `personagem-2.blend` (rig `GUERREIRA_RIG`) aberto:

```python
exec(open(r'tools/blender_pose_helpers.py').read())
rig = bpy.data.objects['GUERREIRA_RIG']
DEF.update(GUERREIRA_DEF)
I = dict(DEF)
action(rig, 'golpe_novo', [(0, I), (6, dict(I, one=False, G=(0.06, -0.04, 1.04), kd=(0, -0.55, 0.84))), (14, I)])
export_glb(r'jogo-samurai-3d/assets/guerreira.glb')
```
Depois rode `python tools/glb2json.py jogo-samurai-3d/assets guerreira` e registre o golpe em `ATTACKS` (e em `COMBO`, se for o caso) no `index.html` do 3D.

### Poses-chave usadas (espaço do personagem: direita, frente, cima)

**Samurai** (`hip=(0,0,0.9)`, `sp=0.12`, duas mãos):

| Ação | Pose principal |
|---|---|
| idle | `G=(0.08,0.1,1.78)`, `kd=(0.3,-0.9,-0.25)`: katana erguida sobre a cabeça, apontando para trás |
| andar | `G=(0.03,0.33,1.08)`, `kd=(0.02,0.86,0.5)`, passada de 0,22 m |
| correr | `lean=28`, `G=(0.24,-0.08,1.0)`, `kd=(0.25,-0.85,-0.45)`: lâmina arrastando atrás, passada de 0,42 m |
| golpe_vertical | quadro 6: `G=(0.02,-0.06,1.92)`, `kd=(0,-0.55,0.83)` → quadro 10: `hip=(0,0.12,0.82)`, `lean=32`, `G=(0.03,0.58,0.98)`, `kd=(0,0.72,-0.69)` |
| golpe_horizontal | quadro 5: `twist=-40`, `G=(0.46,-0.04,1.28)`, `kd=(0.95,-0.3,0.1)` → quadro 9: `twist=45`, `G=(-0.34,0.48,1.22)`, `kd=(-0.88,0.45,0)` |
| golpe_estocada | quadro 5: `G=(0.16,-0.12,1.18)`, `kd=(0,1,0.05)` → quadro 9: `hip=(0,0.32,0.82)`, `G=(0.02,0.82,1.16)` |
| golpe_giro | `G=(0.46,0.25,1.18)`, `kd=(0.95,0.25,-0.05)`, `yaw` de 0 → -360 nos quadros 4–16 (chaves a cada 120°) |

**Guerreira** (`hip=(0,0,0.62)`, `sp=0.32`):

| Ação | Pose principal |
|---|---|
| idle, andar, correr, pular, dano, morte | `one=True` (mão esquerda solta), `G=(0.3,0.06,0.56)`, `kd=(0.04,0.12,0.99)`: naginata de pé ao lado |
| golpe_vertical | quadro 8: `G=(0.06,-0.04,1.04)`, `kd=(0,-0.55,0.84)` → quadro 12: `hip=(0,0.1,0.56)`, `G=(0.05,0.34,0.66)`, `kd=(0,0.84,-0.54)` |
| golpe_horizontal | `G=(0.28,-0.02,0.74)`, `kd=(0.95,-0.25,0.12)` → `G=(-0.18,0.3,0.72)`, `kd=(-0.85,0.52,0)` |
| golpe_estocada | `G=(0.14,-0.1,0.72)` → `hip=(0,0.22,0.56)`, `G=(0.06,0.48,0.74)`, `kd=(0,1,-0.03)` |
| golpe_giro | `G=(0.28,0.12,0.72)`, `kd=(0.96,0.25,-0.06)`, `yaw` de 0 → -360 |

---

## 7. Mapa do código (jogo 3D, `jogo-samurai-3d/index.html`)

| Seção / função | O que faz |
|---|---|
| `buildWorld()` | luzes, céu, lua, água (`Reflector` + shader), ilhas, montanhas, cubos e cinzas |
| `buildTerrain()`, `groundAt()`, `blocked()`, `physics()`, `jump()` | terreno em camadas, colisão, gravidade, plataformas que carregam e pulo duplo |
| `CHARS`, `WEAPONS`, `extractWeapons()` | personagens, armas e encaixe da arma no osso `katana` |
| `silhouetteMaterial()` | material preto com contraluz (via `onBeforeCompile`) |
| `class Fighter` | modelo (clone com `SkeletonUtils`), mixer de animações, sombra, rastro do corte e olhos dos inimigos |
| `updatePlayer()`, `doHits()`, `startAttack()` | controle do jogador, combo e acertos |
| `updateEnemy()`, `spawnWave()` | IA dos inimigos e ondas |
| `updateCamera()`, eventos de ponteiro e roda | as duas câmeras, giro por arrasto e zoom |
| `pickChar()`, `pickWeapon()`, `showOverlay()` | telas e escolha de personagem/arma |
| `window.__game` | gancho de depuração para testes automatizados: `step(dt)`, `render()`, estado, `pickChar`… |

Para testar sem interagir com o jogo: no console, use `__game.state='play'; __game.hideOverlay(); for (let i=0;i<120;i++) __game.step(1/60); __game.render();`.

---

## 8. Fora deste repositório

- **Imagens de referência:** a arte do bonsai e a aquarela de samurai de banco de imagens (com marca d'água) foram usadas só como referência visual e não devem ser versionadas.
- **STL original da guerreira:** `model1.stl` fica com o dono do projeto. A versão processada está dentro de `personagem-2.blend`.
- **Outros trabalhos de modelagem** da mesma conta, em outra pasta (chaveiro, presépio), não fazem parte deste projeto.
