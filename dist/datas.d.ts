/**
 * Validação estrita de datas ISO (uso interno).
 *
 * `Date.parse` NÃO basta: ele rola datas inexistentes para o mês seguinte
 * (ex.: "2027-02-30" vira 2027-03-02 e "2027-02-29" vira 2027-03-01 em ano
 * não bissexto). Perto da fronteira SNCR de 2027-03-03/04 isso mudaria o
 * regime da receita, então o dia do mês é conferido no calendário.
 */
/** true somente para "yyyy-mm-dd" que existe no calendário. */
export declare function diaIsoValido(valor: string): boolean;
/**
 * true para data ISO "yyyy-mm-dd" ou datetime ISO com dia existente e hora
 * válida. Rejeita datas inexistentes (2027-02-30, 2027-13-01, 2027-02-29
 * em ano não bissexto) e formatos não-ISO que `Date.parse` aceitaria.
 */
export declare function dataIsoValida(valor: string): boolean;
