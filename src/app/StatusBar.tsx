import type { LineEnding } from "../files/fileApi";
import "./StatusBar.css";

interface Props {
  dirty: boolean;
  line: number;
  col: number;
  words: number;
  lineEnding: LineEnding;
}

export function StatusBar({ dirty, line, col, words, lineEnding }: Props) {
  return (
    <footer className="status">
      {dirty && <span className="hl">● 未儲存</span>}
      <span>Ln {line}, Col {col}</span>
      <span>{words.toLocaleString("en-US")} 字</span>
      <span className="sp" />
      <span>Markdown</span>
      <span>UTF-8</span>
      <span>{lineEnding === "crlf" ? "CRLF" : "LF"}</span>
    </footer>
  );
}
