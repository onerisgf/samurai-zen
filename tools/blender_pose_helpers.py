"""Sistema de poses usado para animar os personagens no Blender (rodar dentro do Blender).

As animações dos dois personagens foram criadas por script com esta lógica:
cada pose é descrita por poucos alvos (altura do quadril, inclinação, pés, empunhadura
e direção da arma) e o script resolve pernas e braços com IK de 2 ossos, gravando
quaternions nos ossos. Assim dá para criar ou ajustar golpes sem posar osso por osso.

Uso (no Blender, com personagem-samurai.blend ou personagem-2.blend aberto):
    exec(open(r'tools/blender_pose_helpers.py').read())
    rig = bpy.data.objects['SAMURAI_RIG']          # ou 'GUERREIRA_RIG'
    DEF.update(SAMURAI_DEF)                        # ou GUERREIRA_DEF
    action(rig, 'meu_golpe', [(0, dict(DEF)), (8, dict(DEF, G=(0.05, 0.5, 0.9), kd=(0, 0.8, -0.6)))])

Coordenadas das poses ("espaço do personagem"): (direita, frente, cima) em metros.
O personagem olha para -Y no Blender (vira +Z no glTF/Three.js).
Ossos esperados: root, hips, spine, neck, head, thigh/shin/foot.L|R,
upperarm/forearm/hand.L|R e 'katana' (empunhadura: o eixo Y local aponta para a lâmina).
"""
import bpy, math
from mathutils import Vector, Matrix, Quaternion


def C(r, f, u):
    """(direita, frente, cima) do personagem -> coordenadas do Blender."""
    return Vector((-r, -f, u))


def ik(a, t, l1, l2, pole):
    """IK de 2 ossos: devolve (cotovelo/joelho, ponto final alcançável)."""
    d = t - a
    L = max(min(d.length, l1 + l2 - 1e-4), abs(l1 - l2) + 1e-4)
    dn = d.normalized(); t = a + dn * L
    x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(l1 * l1 - x * x, 0))
    pp = pole - dn * pole.dot(dn)
    pp = pp.normalized() if pp.length > 1e-6 else dn.orthogonal().normalized()
    return a + dn * x + pp * h, t


def aim(pb, direction, head=None, twist=0.0):
    """Aponta o osso para 'direction' (espaço da armadura) mantendo o roll de repouso."""
    bone = pb.bone; Mr = bone.matrix_local
    rd = (bone.tail_local - bone.head_local).normalized()
    q = rd.rotation_difference(direction.normalized())
    if twist: q = Quaternion(direction.normalized(), twist) @ q
    h = head if head is not None else pb.head.copy()
    pb.matrix = Matrix.Translation(h) @ (q.to_matrix() @ Mr.to_3x3()).to_4x4()
    bpy.context.view_layer.update()


# Pose padrão. hip = posição do quadril; lean = inclinação do tronco (graus);
# twist = giro do tronco; yaw = giro do corpo todo (golpe giratório);
# fL/fR = pés; G = mão direita (empunhadura); kd = direção da arma;
# sp = distância da mão esquerda na arma (atrás da direita);
# one = True deixa a mão esquerda solta (segura a arma com uma mão); swing = balanço do braço solto.
DEF = dict(hip=(0, 0, 0.9), lean=8, twist=0, yaw=0, head=0, fL=(-0.14, 0.24, 0), fR=(0.17, -0.26, 0),
           G=(0.08, 0.1, 1.78), kd=(0.3, -0.9, -0.25), sp=0.12, one=False, swing=0)
SAMURAI_DEF = dict(hip=(0, 0, 0.9), lean=8, fL=(-0.14, 0.24, 0), fR=(0.17, -0.26, 0),
                   G=(0.08, 0.1, 1.78), kd=(0.3, -0.9, -0.25), sp=0.12, one=False)
GUERREIRA_DEF = dict(hip=(0, 0, 0.62), lean=4, fL=(-0.085, 0.1, 0), fR=(0.085, -0.08, 0),
                     G=(0.3, 0.06, 0.56), kd=(0.04, 0.12, 0.99), sp=0.32, one=True)


def pose(rig, **kw):
    s = dict(DEF); s.update(kw); P = rig.pose.bones
    BL = {b.name: b.length for b in rig.data.bones}
    for pb in P:
        pb.location = (0, 0, 0); pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0)
    bpy.context.view_layer.update()
    R = Matrix.Rotation(math.radians(s['yaw']), 3, 'Z')
    up = Vector((0, 0, 1)); right = R @ C(1, 0, 0); fwd = R @ C(0, 1, 0)
    rb = P['root']; rb.matrix = R.to_4x4() @ rb.bone.matrix_local; bpy.context.view_layer.update()
    spdir = Matrix.Rotation(-math.radians(s['lean']), 3, right) @ up
    aim(P['hips'], up, head=R @ C(*s['hip']))
    aim(P['spine'], spdir, twist=math.radians(s['twist'])); aim(P['neck'], spdir)
    aim(P['head'], Matrix.Rotation(-math.radians(s['head']), 3, right) @ spdir)
    ankle_h = P['foot.L'].bone.head_local.z
    for side, key in (('L', 'fL'), ('R', 'fR')):
        ank = R @ C(*s[key]) + Vector((0, 0, ankle_h)); a = P[f'thigh.{side}'].head.copy()
        k, ank = ik(a, ank, BL[f'thigh.{side}'], BL[f'shin.{side}'], fwd + up * 0.05)
        aim(P[f'thigh.{side}'], k - a); aim(P[f'shin.{side}'], ank - k); aim(P[f'foot.{side}'], fwd - up * 0.3)
    G = R @ C(*s['G']); kd = (R @ C(*s['kd'])).normalized()
    targets = [('R', G)]
    if s['one']:
        sh = P['upperarm.L'].head.copy(); targets.append(('L', sh + R @ C(-0.13, 0.03 + s['swing'], -0.4)))
    else:
        targets.append(('L', G - kd * s['sp']))
    for side, tgt in targets:
        sh = P[f'upperarm.{side}'].head.copy(); out = right if side == 'R' else -right
        e, w = ik(sh, tgt, BL[f'upperarm.{side}'], BL[f'forearm.{side}'], -up + out * 0.7 - fwd * 0.2)
        aim(P[f'upperarm.{side}'], e - sh); aim(P[f'forearm.{side}'], w - e); aim(P[f'hand.{side}'], (w - e).normalized())
    aim(P['katana'], kd)


def key(rig, frame):
    for pb in rig.pose.bones:
        pb.keyframe_insert('rotation_quaternion', frame=frame)
        if pb.name in ('root', 'hips') or not pb.bone.use_connect:
            pb.keyframe_insert('location', frame=frame)


def action(rig, name, frames):
    """Cria (ou recria) uma ação: frames = [(quadro, dict_de_pose), ...]. 30 fps."""
    old = bpy.data.actions.get(name)
    if old: bpy.data.actions.remove(old)
    act = bpy.data.actions.new(name); act.use_fake_user = True
    rig.animation_data_create(); rig.animation_data.action = act
    for f, kw in frames:
        pose(rig, **kw); key(rig, f)
    return act


def export_glb(path):
    """Exporta todas as ações como animações separadas (mesmas opções usadas no projeto)."""
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=False, export_yup=True,
                              export_animations=True, export_animation_mode='ACTIONS', export_skins=True,
                              export_def_bones=False, export_apply=False, export_force_sampling=True,
                              export_frame_range=False)
