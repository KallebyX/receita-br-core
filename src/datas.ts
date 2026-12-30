/**
 * Validação estrita de datas ISO (uso interno).
 *
 * `Date.parse` NÃO basta: ele rola datas inexistentes para o mês seguinte
 * (ex.: "2027-02-30" vira 2027-03-02 e "2027-02-29" vira 2027-03-01 em ano
 * não bissexto). Perto da fronteira SNCR de 2027-03-03/04 isso mudaria o
 * regime da receita, então o dia do mês é conferido no calendário.
 */

const DIA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
// yyyy-mm-dd, opcionalmente seguido de hora ISO (hh:mm[:ss[.fff]]) e fuso
// (Z ou ±hh:mm / ±hhmm / ±hh).
const DATA_ISO =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}(?::?\d{2})?)?)?$/;

function diasNoMes(ano: number, mes: number): number {
  const bissexto = ano % 4 === 0 && (ano % 100 !== 0 || ano % 400 === 0);
  return [31, bissexto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1] ?? 0;
}

/** true somente para "yyyy-mm-dd" que existe no calendário. */
export function diaIsoValido(valor: string): boolean {
  const m = DIA_ISO.exec(valor);
  if (!m) return false;
  const [, ano, mes, dia] = m.map(Number);
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasNoMes(ano, mes);
}

/**
 * true para data ISO "yyyy-mm-dd" ou datetime ISO com dia existente e hora
 * válida. Rejeita datas inexistentes (2027-02-30, 2027-13-01, 2027-02-29
 * em ano não bissexto) e formatos não-ISO que `Date.parse` aceitaria.
 */
export function dataIsoValida(valor: string): boolean {
  const m = DATA_ISO.exec(valor);
  if (!m) return false;
  if (!diaIsoValido(valor.slice(0, 10))) return false;
  const [, , , , hora, minuto, segundo] = m;
  if (hora === undefined) return true;
  return (
    Number(hora) <= 23 &&
    Number(minuto) <= 59 &&
    (segundo === undefined || Number(segundo) <= 59)
  );
}
