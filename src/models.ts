export interface Tag {
  id: string;
  name: string;
}

export interface Receipt {
  id: string;
  vendor: string;
  date: string; // YYYY-MM-DD
  total: number;
  description: string;
  tagId: string | null;
  filename: string; // original upload name
  storedFile: string | null; // name inside the uploads dir; null for seeded receipts
  createdAt: string;
}

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  paid: boolean;
}

export interface Db {
  tags: Tag[];
  receipts: Receipt[];
  bills: Bill[];
  /** learned mapping: normalized vendor -> tag id */
  vendorTags: Record<string, string>;
}
