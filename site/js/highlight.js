/**
 * Resaltador de sintaxis ligero (cero dependencias) para Dentro del silicio.
 * Soporta: python, r, c, asm (x86_64 Intel) y spec.
 */

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const RULES = {
  python: [
    { cls: "tok-com", re: /#[^\n]*/ },
    { cls: "tok-kw", re: /\b(?:def|return|if|else|elif|for|in|while|break|continue|pass|and|or|not|import|from|as|assert)\b/ },
    { cls: "tok-type", re: /\b(?:int|float|str|bool|None|True|False)\b/ },
    { cls: "tok-fn", re: /\b(?:abs|print|len|LOAD_FAST|BINARY_OP|RETURN_VALUE|LOAD_GLOBAL|RESUME)\b/ },
    { cls: "tok-num", re: /\b0x[0-9a-fA-F]+\b|\b\d+\b/ },
    { cls: "tok-op", re: /->|\/\/|<<|>>|[+\-*/%^=<>!&|~]+/ },
  ],
  r: [
    { cls: "tok-com", re: /#[^\n]*/ },
    { cls: "tok-kw", re: /\b(?:function|return|if|else|for|in|while|TRUE|FALSE|NULL)\b/ },
    { cls: "tok-fn", re: /\b(?:trunc|stopifnot|cat|print|GETVAR\.OP|ADD\.OP|SUB\.OP|MUL\.OP|RETURN\.OP)\b/ },
    { cls: "tok-num", re: /\b\d+(?:\.\d+)?(?:e\d+)?L?\b/ },
    { cls: "tok-op", re: /<-|[+\-*/=<>]+/ },
  ],
  c: [
    { cls: "tok-com", re: /\/\/[^\n]*|\/\*[\s\S]*?\*\// },
    { cls: "tok-kw", re: /\b(?:return|if|else|for|while|goto|extern|void|const|static)\b/ },
    { cls: "tok-type", re: /\b(?:int64_t|uint64_t|int32_t|uint8_t|int|long|double|char|size_t)\b/ },
    { cls: "tok-fn", re: /\b(?:add_i64|sub_i64|mul_i64|div_i64|main|printf|assert)\b/ },
    { cls: "tok-num", re: /\b0x[0-9a-fA-F]+\b|\b\d+(?:LL)?\b/ },
    { cls: "tok-op", re: /[+\-*/%=<>!&|^]+/ },
  ],
  asm: [
    { cls: "tok-com", re: /(?:;|#)[^\n]*/ },
    { cls: "tok-label", re: /\b[a-zA-Z_][a-zA-Z0-9_]*:/ },
    { cls: "tok-kw", re: /\b(?:mov|add|sub|imul|idiv|div|mul|cqo|cdq|lea|push|pop|ret|call|cmp|test|jmp|je|jne|jg|jl|jge|jle|xor|and|or|shl|shr|endbr64|nop)\b/ },
    { cls: "tok-reg", re: /\b(?:rax|rbx|rcx|rdx|rsi|rdi|rbp|rsp|rip|eax|ebx|ecx|edx|esi|edi|r8|r9|r10|r11|r12|r13|r14|r15)\b/ },
    { cls: "tok-type", re: /\b(?:QWORD|DWORD|WORD|BYTE|PTR)\b/ },
    { cls: "tok-num", re: /\b0x[0-9a-fA-F]+\b|\b\d+\b/ },
    { cls: "tok-op", re: /[\[\]+\-*,]/ },
  ],
  spec: [
    { cls: "tok-fn", re: /\b(?:add_i64|sub_i64|mul_i64|div_i64|trunc)\b/ },
    { cls: "tok-reg", re: /\b(?:rax|rdi|rsi|rdx|RFLAGS|ZF|SF|OF|CF|LEA)\b/ },
    { cls: "tok-type", re: /\b(?:int64_t|64 bits)\b/ },
    { cls: "tok-num", re: /-?\b\d+\b/ },
    { cls: "tok-op", re: /->|!=|==|[+\-*/]/ },
  ],
};

export function highlightCode(code, lang) {
  const rules = RULES[lang === "py" ? "python" : lang];
  if (!rules) return escapeHtml(code);

  const combined = new RegExp(
    rules.map((r, i) => `(?<g${i}>${r.re.source})`).join("|"),
    "g"
  );

  let out = "";
  let last = 0;
  for (const m of code.matchAll(combined)) {
    if (m.index > last) {
      out += escapeHtml(code.slice(last, m.index));
    }
    const groups = m.groups || {};
    let cls = "";
    for (let i = 0; i < rules.length; i++) {
      if (groups[`g${i}`] !== undefined) {
        cls = rules[i].cls;
        break;
      }
    }
    out += `<span class="${cls}">${escapeHtml(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  if (last < code.length) {
    out += escapeHtml(code.slice(last));
  }
  return out;
}
