import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {map, Observable, switchMap} from 'rxjs';
import {Contact, ContactResponse} from './contacts';

@Service()
export class ContactService {
  private http = inject(HttpClient);

  getContacts(): Observable<Contact[]> {
    return this.http.get<ContactResponse>("/contacts").pipe(
      map(response => {
        return response.contacts;
      })
    );
  }

  importHubSpot(source: string) {
    return this.http.post("/contacts/imports", null, {
      params: {source}
    }).pipe(
      switchMap(() => this.getContacts())
    )
  }
}
