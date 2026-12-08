import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {Contact, ContactResponse} from './contacts';

@Service()
export class ContactService {
  private baseUrl = 'http://localhost:8081/contacts';
  private http = inject(HttpClient);

  getContacts(): Observable<ContactResponse> {
    return this.http.get<ContactResponse>(this.baseUrl);
  }
}
