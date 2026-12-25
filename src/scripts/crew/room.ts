// La pièce qui se reflète sur les Poks, éclairée comme un plateau photo : une grande boîte douce devant, à gauche, deux bandes
// derrière pour découper les bords, un peu de chaleur renvoyée par le sol, et du noir partout ailleurs. C'est ce noir qui donne sa forme au reflet.
// Elle est blanche : la peau (skin.ts) lui donne la couleur de la grande lumière, et le sol (floor.ts) la fait tourner avec elle.
import { BackSide, BoxGeometry, Color, DoubleSide, Mesh, PlaneGeometry, PMREMGenerator, Scene as World, ShaderMaterial, Vector2, type IUniform, type WebGLRenderer } from "three";

const KEY = Math.atan2(-5.6, 6.2); // d'où vient la grande boîte, autour de la verticale
// La boîte suit la lampe du plateau, mais toujours un peu plus sur le côté (à gauche quand elle est en face) :
// le corps tourne dans la lumière, et le reflet tombe sur l'épaule, pas entre les yeux.
export const swing: IUniform<Vector2> = { value: new Vector2(1, 0) }; // cet écart (cosinus, sinus), pour la peau
export function turnTo(azimuth: number) {
  const side = azimuth - 0.2, more = (0.5 * side) / (Math.abs(side) + 0.12);
  swing.value.set(Math.cos(more), Math.sin(more));
  return azimuth + more - KEY;
}

export function studio(renderer: WebGLRenderer) {
  const room = new World();
  // Un panneau de toile : vif au centre, éteint vers les bords, sans arête.
  const panel = (w: number, h: number, x: number, y: number, z: number, power: number, soft = 0.5, tint = "#fff") => {
    const material = new ShaderMaterial({
      uniforms: { c: { value: new Color(tint).multiplyScalar(power) }, soft: { value: soft } }, side: DoubleSide, depthWrite: false, transparent: true,
      vertexShader: "varying vec2 p; void main() { p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "varying vec2 p; uniform vec3 c; uniform float soft; void main() { vec2 e = smoothstep(vec2(1.), vec2(1. - soft), abs(p)); gl_FragColor = vec4(c, e.x * e.y); }",
    });
    const m = new Mesh(new PlaneGeometry(w, h), material);
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
  };
  room.add(new Mesh(new BoxGeometry(40, 40, 40), new ShaderMaterial({
    side: BackSide, vertexShader: "varying float y; void main() { y = position.y / 20.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying float y; void main() { gl_FragColor = vec4(vec3(.012, .012, .015) * (1. + .8 * y), 1.); }",
  })));
  panel(8.4, 7, -5.6, 8, 6.2, 26, 0.85); // la grande boîte
  panel(2.6, 13, 6.6, 3, -8, 9, 0.7); // la bande de droite, derrière
  panel(2.2, 12, -7.4, 3, -7.4, 5, 0.7); // celle de gauche, plus discrète
  panel(11, 2.6, 0, 9.5, -6, 4, 0.7); // au-dessus, pour les têtes
  panel(14, 4, 1, -6, 6, 0.5, 0.8, "#ffc9a3"); // le sol, tiède
  const maker = new PMREMGenerator(renderer), { texture } = maker.fromScene(room, 0.03);
  maker.dispose();
  return texture;
}
