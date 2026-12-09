import type { DataTable } from "@/lib/tools/aptitude-practice/types";
import s from "./aptitude-practice.module.css";

/** A small data table for data interpretation questions. */
export function DataTableView({ table }: { table: DataTable }) {
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <caption>{table.caption}</caption>
        <thead>
          <tr>
            {table.head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r) => (
            <tr key={String(r[0])}>
              {r.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row">
                    {c}
                  </th>
                ) : (
                  <td key={i} className="num">
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
