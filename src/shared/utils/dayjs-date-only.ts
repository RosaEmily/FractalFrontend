import dayjs from "dayjs";

/*
 * ⚠️ Laravel serializa un campo `date` (sin hora) como medianoche UTC
 * (`2026-12-04T00:00:00.000000Z`). `dayjs()` lo convierte a la hora local: en
 * Lima (UTC-5) daba el día ANTERIOR (03/12). Una fecha sin hora no tiene zona:
 * se interpreta como ese día, en local. Se corrige en el parseo de dayjs para
 * cubrir de una vez grids, adaptadores y reportes.
 */
const DATE_ONLY_UTC = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0+)?Z$/;

type Parseable = { parse: (cfg: { date?: unknown }) => unknown };

dayjs.extend((_option, dayjsClass) => {
  const proto = dayjsClass.prototype as unknown as Parseable;
  const parse = proto.parse;

  proto.parse = function (this: unknown, cfg: { date?: unknown }) {
    const dateOnly = typeof cfg.date === "string" ? DATE_ONLY_UTC.exec(cfg.date) : null;
    if (dateOnly) cfg.date = dateOnly[1];

    return parse.call(this, cfg);
  };
});
