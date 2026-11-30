// 侧栏与 llms 共用的分组类型。
export interface DocItem {
  text: string;
  link: string;
}
export interface DocGroup {
  text: string;
  items: DocItem[];
}
export interface Audience {
  /** llms.txt 里的二级标题 */
  title: string;
  groups: DocGroup[];
}
