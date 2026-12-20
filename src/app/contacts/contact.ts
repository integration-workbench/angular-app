export interface Contact {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  version: number;
}
export interface ContactResponse {
  contacts: Contact[];
  length: number;
  pageIndex: number;
  pageSize: number;
}
