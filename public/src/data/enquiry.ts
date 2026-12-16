export type EnquiryType = "normal" | "rental" | "buyer";

export function enquiryTypeFromSelection(selection: string): EnquiryType {
  if (selection === "Rent a machine") return "rental";
  if (selection === "Buy a machine") return "buyer";
  return "normal";
}
