import {Component, effect, inject} from '@angular/core';
import {Contact} from '../contacts';
import {MatListModule} from '@angular/material/list';
import {ContactService} from '../contact-service';
import {AsyncPipe} from '@angular/common';

@Component({
  imports: [
    MatListModule,
    AsyncPipe
  ],
  selector: 'contact-list',
  styleUrl: './contact-list.css',
  templateUrl: './contact-list.html',
})
export class ContactListComponent {
  private contactService = inject(ContactService);

  contacts: Contact[];

  constructor() {
    effect(() => {
      let contactResponse = this.contactService.getContacts();
      this.contacts = contactResponse.contacts;
    });
  }
}
