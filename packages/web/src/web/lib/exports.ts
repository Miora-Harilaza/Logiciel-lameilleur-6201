import * as XLSX from "xlsx";

/** Télécharge un fichier Excel (.xlsx) à partir de lignes déjà filtrées. */
export function downloadXlsx<T>(fileName: string, sheetName: string, rows: T[], columns: { header: string; value: (row: T) => string | number }[]) {
  const data = rows.map((row) => Object.fromEntries(columns.map((c) => [c.header, c.value(row)])));
  const sheet = XLSX.utils.json_to_sheet(data);
  sheet["!cols"] = columns.map((c) => ({ wch: Math.max(12, c.header.length + 4) }));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, sheetName.slice(0, 31));
  XLSX.writeFile(book, fileName);
}
