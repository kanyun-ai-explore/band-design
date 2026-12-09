/**
 * 人停下了一个回合的唯一说法：「停下了回合 #3」，给了 `who` 前面带名字（「小林停下了回合 #3」）。线程里那一行、回合栏、
 * 第一版之前的主区与阶段回看、对话框上方都读它，别在调用点再写一遍。不依赖 React：端到端用例也从子路径
 * `band-design/display` 引，断言跟着说法走，不抄一遍字面文案。
 */
export function stoppedTurnText(number: number, who?: string): string {
  return `${who ? `${who} ` : ""}停下了回合 #${number}`;
}
