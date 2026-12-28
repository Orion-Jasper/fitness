export const moves = [
  ["椅子深蹲", "10次", "椅子靠墙固定，臀部向后坐，轻触椅面再站起。"],
  ["靠墙俯卧撑", "12次", "双手撑墙，身体成直线，缓慢屈肘再推回。"],
  ["水瓶划船", "12次", "微屈膝，臀部后移，背部自然挺直，将水瓶拉向腰部。"],
  ["臀桥", "12次", "仰卧屈膝，脚踩地，收紧臀部抬髋，避免过度挺腰。"],
  [
    "上斜平板支撑",
    "20秒",
    "双手撑稳固桌面，腹部收紧，保持身体成直线，正常呼吸。",
  ],
];
// Side view keyframes: head, shoulder, elbow, hand, hip, knee, heel, toe.
const poses = [
  [
    [120, 22, 120, 41, 145, 48, 170, 48, 120, 84, 120, 118, 120, 151, 138, 151],
    [119, 65, 106, 82, 132, 80, 156, 78, 81, 116, 118, 118, 120, 151, 138, 151],
    "M53 151V68M53 123H96V151",
  ],
  [
    [150, 28, 140, 45, 166, 54, 192, 64, 119, 85, 102, 118, 85, 151, 103, 151],
    [185, 48, 170, 61, 153, 82, 192, 64, 138, 95, 112, 123, 85, 151, 103, 151],
    "M198 10V153",
  ],
  [
    [153, 43, 138, 56, 138, 82, 138, 108, 99, 79, 116, 113, 109, 151, 126, 151],
    [153, 43, 138, 56, 108, 50, 110, 76, 99, 79, 116, 113, 109, 151, 126, 151],
    "",
  ],
  [
    [
      45, 142, 65, 145, 89, 149, 111, 150, 115, 145, 145, 108, 169, 151, 186,
      151,
    ],
    [
      45, 142, 65, 145, 89, 149, 111, 150, 107, 119, 151, 103, 169, 151, 186,
      151,
    ],
    "",
  ],
  [
    [189, 45, 173, 56, 173, 82, 173, 107, 127, 86, 83, 115, 35, 147, 48, 151],
    [189, 44, 173, 55, 173, 81, 173, 107, 127, 85, 83, 115, 35, 147, 48, 151],
    "M155 151V113H213V151",
  ],
];
export function demo(i) {
  const [a, b, prop] = poses[i];
  function motion(key, fn) {
    const v = fn(a),
      w = fn(b);
    return `${key}="${v}"><animate attributeName="${key}" values="${v};${w};${v}" dur="3s" repeatCount="indefinite"/>`;
  }
  function limb(ids, color, width) {
    return `<polyline stroke="${color}" stroke-width="${width}" ${motion("points", (p) => ids.map((j) => p.slice(2 * j, 2 * j + 2)).join(" "))}</polyline>`;
  }
  const circle = (j, r, color) =>
    `<g><animateTransform attributeName="transform" type="translate" values="${[a, b, a].map((p) => p.slice(j * 2, j * 2 + 2).join(" ")).join(";")}" dur="3s" repeatCount="indefinite"/><circle r="${r}" fill="${color}"/></g>`;
  return `<svg class="demo" viewBox="0 0 240 170" role="img" aria-label="${moves[i][0]}侧面动作示范" fill="none" stroke-linecap="round" stroke-linejoin="round">
 <path d="M15 157H225 ${prop}" stroke="currentColor" opacity=".45" stroke-width="5"/>
 ${limb([4, 5, 6, 7], "var(--ink)", 10)}${limb([0, 1], "var(--ink)", 8)}${limb([1, 4], "#13b895", 19)}${limb([1, 2, 3], "var(--blue)", 8)}${circle(0, 11, "var(--ink)")}${i === 2 ? circle(3, 8, "#ff9753") : ""}</svg>`;
}
