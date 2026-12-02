# Especificação — Samurai Zen

Este documento descreve **o que o jogo é e como se comporta**, com os valores usados hoje no código.
O código está em `jogo-samurai-3d/index.html` (3D) e `jogo-samurai/index.html` (2D). Quando um valor mudar no código, atualize aqui.

---

## 1. Direção de arte

| Item | Regra |
|---|---|
| Paleta | Tons de cinza. Vermelho `#c3121c` só para vidas, olhos dos inimigos, aviso de golpe e respingos. |
| Personagens | Silhuetas pretas (`0x050505`), sem rosto e sem textura. Para não sumirem na água escura, têm uma borda de contraluz feita no shader (*rim*). |
| Cenário | Low poly facetado (*flat shading*): bonsai sobre rochas, lua cheia, lago espelhado, montanhas na névoa e cubos de ardósia flutuando. |
| Atmosfera | Névoa exponencial `0x121214` com densidade `0.016`, cinzas caindo, ondinhas na água e reflexos. |
| Tipografia | Georgia / serif. HUD discreto em caixa alta espaçada. |

Referência original: arte de um bonsai low poly diante da lua cheia (só referência visual, não incluída no repositório).

---

## 2. Jogo 3D (Three.js 0.170.0)

### 2.1 Loop de jogo
- Arena circular com **raio de 32 m** sobre a água. A ilha principal com o bonsai fica em `(0, -26)`.
- Inimigos chegam em **ondas**. A onda *n* tem `min(2 + n, 10)` ronins, que nascem a 24–30 m do jogador. A primeira onda chega 1,5 s depois do início. Quando todos morrem, a próxima vem 3 s depois.
- Pontuação: `100 × número da onda` por inimigo derrotado.
- Jogador com **5 vidas**. Depois de levar um golpe, fica 1,1 s invulnerável e é empurrado para trás a 5 m/s.
- Estados: `title` → `play` ⇄ `pause` → `over`. A tela inicial e a de fim de jogo têm a escolha de personagem e de arma.

### 2.2 Personagens (jogáveis)

| Chave | Nome | Arquivo | Altura | Andar / correr (m/s) | Arma sugerida |
|---|---|---|---|---|---|
| `samurai` | Samurai | `samurai.gltf.json` | ~1,86 m | 3,4 / 7,2 | katana |
| `guerreira` | Guerreira | `guerreira.gltf.json` | 1,65 m | 3,6 / 7,6 | naginata |

- Os dois usam o **mesmo conjunto de 11 animações**, com os mesmos nomes. Cada um tem as próprias poses: a guerreira, por exemplo, anda segurando a arma de pé com uma mão.
- O chapéu de palha (`KASA`) faz parte do modelo do samurai e só aparece nos inimigos.

### 2.3 Armas (encaixáveis)

| Chave | Malha de origem | Rastro do corte (Y local do osso) | Multiplicador de alcance |
|---|---|---|---|
| `katana` | `KATANA` (samurai) | 0,25 → 0,95 | 1,0 |
| `naginata` | `NAGINATA` (guerreira) | 1,0 → 1,45 | 1,35 |

- Qualquer personagem pode usar qualquer arma.
- Ao carregar, o jogo converte a malha da arma para o espaço do osso `katana` e a encaixa como filha desse osso no personagem escolhido. As malhas originais ficam escondidas.
- **Convenção do rig:** o osso `katana` fica na empunhadura (mão direita) e o **eixo Y local aponta para a ponta da lâmina**. Uma arma nova precisa seguir essa convenção.

### 2.4 Golpes

Janelas em segundos desde o início da animação. Alcance em metros (vezes o multiplicador da arma). Arco em radianos, centrado na direção em que o personagem olha.

| Golpe | Animação | Ativo | Alcance | Arco | Avanço (m/s) |
|---|---|---|---|---|---|
| Corte vertical (combo 1) | `golpe_vertical` | 0,27–0,47 | 2,2 | 1,9 | 1,6 |
| Corte horizontal (combo 2) | `golpe_horizontal` | 0,22–0,42 | 2,4 | 3,1 | 1,2 |
| Estocada (combo 3) | `golpe_estocada` | 0,24–0,46 | 3,0 | 0,9 | 5,0 |
| Giro (K, recarga de 1,4 s) | `golpe_giro` | 0,14–0,56 | 2,6 | 360° | 0,5 |

- **Combo:** um J apertado durante o golpe é guardado e encadeia o próximo golpe logo depois que a janela ativa termina.
- **Altura:** o golpe só acerta quem está a menos de 1,4 m de altura de diferença.
- **Inimigos:** morrem com 1 golpe.

### 2.5 Inimigos (ronins das sombras)
- Usam o modelo do samurai com `KASA`, katana e olhos vermelhos. Velocidade entre 2,0 e 2,8 m/s, mais 0,12 por onda.
- **Comportamento:**
  - Andam até o jogador.
  - Se afastam uns dos outros quando estão a menos de 1,6 m.
  - Pulam, com pulo duplo, quando o jogador está mais de 0,7 m acima e a menos de 6,5 m, ou quando ficam presos numa parede por mais de 0,25 s.
- **Ataque:**
  - Começa a menos de 2,1 m, na mesma altura (±1,2 m) e com a recarga zerada.
  - Preparação de 0,5 s, com a animação em 45% da velocidade e um **brilho vermelho na ponta da lâmina** como aviso.
  - Golpe em 130% da velocidade, que acerta entre 0,05 e 0,25 s se o jogador estiver a menos de 2,3 m e dentro de ±0,9 rad.
  - Recarga de 1 a 2 s.

### 2.6 Física e terreno
- Gravidade de **19 m/s²**. O pulo sai a 8,4 m/s (~1,9 m de altura) e o pulo duplo a 7,4 m/s (~3,3 m somando os dois).
- **Terreno da ilha:**
  - Na carga, os triângulos virados para cima (normal.y > 0,35) das rochas e das copas são rasterizados numa grade de **0,25 m**.
  - Cada célula guarda uma lista de alturas, porque há mais de uma camada: rocha embaixo e copa em cima.
  - O tronco vira um cilindro sólido, calculado a partir dos vértices da casca.
- **Movimento:**
  - Degrau máximo de 0,45 m (`STEP`).
  - Uma superfície entre `STEP` e 1,6 m acima dos pés (`BODY`) bloqueia o caminho. Os eixos são testados separados, para o personagem deslizar na parede.
  - Andar para fora de uma borda mais alta que `STEP` faz cair.
- **Cubos flutuantes:**
  - São plataformas analíticas (quadrado girado de lado `3,4 × escala` e topo em `0,675 × escala`).
  - Sobem e descem 0,3 m e giram devagar.
  - Quem está em cima é carregado: posição, rotação e altura acompanham o cubo.
  - Há 11 cubos, dos quais 4 formam uma escada da água até a copa do bonsai.

### 2.7 Câmeras (tecla C)

| Câmera | Distância (zoom pela roda) | Inclinação | Movimento WASD |
|---|---|---|---|
| Terceira pessoa | 7,2 m (4–13) | 0,32 rad (0,05–0,75) | relativo ao giro da câmera |
| Lateral | 15,5 m (9–26) | 0,12 rad (0,02–0,60) | relativo ao giro da câmera |

- Arrastar o mouse gira a câmera. Um clique rápido sem arrastar (menos de 6 px) ataca.
- As duas câmeras acompanham a altura do jogador, com suavização exponencial.

### 2.8 Render
- `ACESFilmicToneMapping`, exposição 1,05, pixel ratio de no máximo 1,75.
- Luzes: hemisférica `0x9a9aa2` a 0,55, luz principal direcional vinda da esquerda e do alto (1,7) e contraluz direcional vinda da lua (1,9).
- **Água:**
  - `Reflector` com shader próprio: cor `0x0d0d0e`, reflexo a 42% com fresnel, ondulação por senos e névoa manual.
  - Atenção: a opção `color` do Reflector **sobrescreve** a cor do shader.
- **Céu e lua:**
  - Céu: cilindro de raio 300 com a textura `ceu.png` espelhada 3 vezes.
  - Lua: sprite `lua.png`.
  - O brilho da lua fica na *layer* 1, para não aparecer no reflexo.

---

## 3. Personagens no Blender

### 3.1 Esqueleto (os dois personagens)
`root, hips, spine, neck, head, thigh/shin/foot.L|R, upperarm/forearm/hand.L|R, katana` (o samurai também tem `hair1..3`).
- O personagem olha para **-Y** no Blender, o que vira +Z no glTF.
- Os nomes viram `thighL`, `handR` etc. no Three.js, porque o loader tira os pontos dos nomes.

### 3.2 Animações (30 fps)

| Ação | Quadros | Loop | Uso |
|---|---|---|---|
| `idle` | 0–60 | sim | parado (o samurai na guarda alta, como na referência) |
| `andar` | 0–30 | sim | caminhada |
| `correr` | 0–20 | sim | corrida (SHIFT) |
| `pular` | 0–12 | não | no ar |
| `golpe_vertical` | 0–22/24 | não | combo 1 |
| `golpe_horizontal` | 0–20 | não | combo 2 |
| `golpe_estocada` | 0–21 | não | combo 3 |
| `golpe_giro` | 0–26 | não | giro de 360° |
| `dano` | 0–14 | não | levou golpe |
| `morte` | 0–40 | não | derrota |
| `guarda_baixa` | 0–60 | sim | inimigos parados |

As poses são geradas por `tools/blender_pose_helpers.py`: são alvos de quadril, pés, empunhadura e direção da arma, resolvidos com IK de 2 ossos. Os valores de cada pose estão documentados em `docs/handoff.md` (seção "Como recriar ou ajustar animações").

### 3.3 Malhas

| Personagem | Arquivo | Faces | Observação |
|---|---|---|---|
| Samurai | `personagem-samurai.blend` | ~340 + katana + KASA | modelado com prismas low poly, cada peça com peso 1 num osso |
| Guerreira | `personagem-2.blend` | ~10.000 + naginata | veio de `model1.stl` (64 mil faces, em mm). Foi girada, escalada para 1,65 m e reduzida para 16% das faces |

Pesos da guerreira: calculados pela distância a cada osso, com máscaras por região (cabelo na cabeça, saia nas pernas). As mangas ficam com 62–75% no braço e o resto no tronco, para não entrarem no corpo.

---

## 4. Jogo 2D (Canvas 2D)
- Tela de 1280×720, horizonte em y=470 e mundo com 7.200 px de largura.
- **Profundidade:** z vai de 0 a 1. Os pés ficam entre y=575 e y=690, e a escala do personagem vai de 0,70 a 1,10.
- **Parallax:** céu 0,04, lua 0,07, montanhas 0,18, ilhas 0,42, personagens 0,86–1,10, cubos de primeiro plano 1,45 e juncos 1,5.
- Os personagens são desenhados por código: rig 2D com IK, hakama, mangas, rabo de cabelo com física de mola e rastro do corte.
- Os assets são PNGs renderizados do Blender, e o cubo é uma sequência de 24 quadros (`cubo_sheet.png`).

---

## 5. Pipeline e formatos
- **Exportar:** Blender → `.glb` (`export_animation_mode='ACTIONS'`, skins ligados, `export_force_sampling=True`).
- **Converter:** `.glb` → `.gltf.json` com `tools/glb2json.py`. É o que o jogo carrega, porque a hospedagem de artefatos do Claude não serve `.glb`.
- **Peças de impressão:** STL em mm, fechado, base plana em z=0. Recomendação: PLA, suporte em árvore, camada de 0,12–0,16 mm.
