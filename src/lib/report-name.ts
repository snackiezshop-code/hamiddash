// File name of the monthly PDF, shared by the download button and the report route.
const BULAN = [
  "JANUARI", "FEBRUARI", "MARET", "APRIL", "MEI", "JUNI",
  "JULI", "AGUSTUS", "SEPTEMBER", "OKTOBER", "NOVEMBER", "DESEMBER",
];
export const reportFilename = (year: number, month: number) => `Laporan Bulanan Kost Mujair 12 - ${BULAN[month - 1]} ${year}.pdf`;
