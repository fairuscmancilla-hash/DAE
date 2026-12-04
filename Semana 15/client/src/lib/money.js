const formatter = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
});

export function formatMoney(value) {
  return formatter.format(Number(value) || 0);
}
