import {inject, Service} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Observable, switchMap} from 'rxjs';
import {Contact, ContactResponse} from './contact';

@Service()
export class ContactService {
  private http = inject(HttpClient);

  getContact(id: number): Observable<Contact> {
    return this.http.get<Contact>(`/contacts/${id}`);
  }

  getContacts(pageIndex = 0, pageSize = 5): Observable<ContactResponse> {
    return this.http.get<ContactResponse>("/contacts", {
      params: {
        page: pageIndex,
        size: pageSize,
      }
    });
  }

  importContacts(source: string): Observable<ContactResponse> {
    return this.http.post("/contacts/imports", null, {
      params: {source}
    }).pipe(
      switchMap(() => this.getContacts())
    )
  }

  updateContact(contact: Contact, expectedVersion: number): Observable<Contact> {
    return this.http.put<Contact>(`/contacts/${contact.id}`, contact, {
      params: {expectedVersion: expectedVersion}
    });
  }
}
