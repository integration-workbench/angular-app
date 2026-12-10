import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {map, Observable, switchMap} from 'rxjs';
import {Contact, ContactResponse} from './contacts';

@Service()
export class ContactService {
  private http = inject(HttpClient);

  getContacts(pageIndex = 0, pageSize = 5): Observable<ContactResponse> {
    return this.http.get<ContactResponse>("/contacts", {
      params: {
        page: pageIndex,
        size: pageSize,
      }
    });
  }

  importContacts(source: string) {
    return this.http.post("/contacts/imports", null, {
      params: {source}
    }).pipe(
      switchMap(() => this.getContacts())
    )
  }
}
