/** Formato: `port|proto|dest<Host|Group>;...` — espelha FirewallRuleParser.java */

export type FirewallRule = Record<string, string | number>;

export function parseRules(rules: string | null | undefined): FirewallRule[] {
  const parsed: FirewallRule[] = [];
  if (rules == null || rules.trim() === "") return parsed;

  const parts = rules.split(";");
  for (let part of parts) {
    part = part.trim();
    if (part === "") continue;

    const idxStart = part.lastIndexOf("<");
    const idxEnd = part.lastIndexOf(">");
    if (idxStart === -1 || idxEnd === -1 || idxEnd <= idxStart) {
      throw new Error(`Regra mal formatada: ${part}`);
    }

    const protoPortHost = part.slice(0, idxStart);
    const type = part.slice(idxStart + 1, idxEnd).toLowerCase();

    const values = protoPortHost.split("|");
    if (values.length !== 3) {
      throw new Error(`Esperado 3 valores separados por | em: ${protoPortHost}`);
    }

    const map: FirewallRule = {};
    const p0 = values[0].trim();
    if (/^\d+$/.test(p0)) {
      map.port = parseInt(p0, 10);
    } else {
      map.port = p0;
    }
    map.proto = values[1].trim();
    if (type === "host") {
      map.host = values[2].trim();
    } else if (type === "group") {
      map.group = values[2].trim();
    }

    parsed.push(map);
  }
  return parsed;
}
