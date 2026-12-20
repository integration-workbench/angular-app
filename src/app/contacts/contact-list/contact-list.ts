import {Component, inject, signal, ViewChild} from '@angular/core';
import {HttpErrorResponse} from '@angular/common/http';
import {MatListModule} from '@angular/material/list';
import {MatButtonModule} from '@angular/material/button';
import {MatInputModule} from '@angular/material/input';
import {MatSnackBar} from '@angular/material/snack-bar';
import {ContactService} from '../contact-service';
import {Contact, ContactResponse} from '../contact';
import {finalize} from 'rxjs';
import {
  MatCell,
  MatCellDef,
  MatColumnDef,
  MatHeaderCell,
  MatHeaderCellDef,
  MatHeaderRow,
  MatHeaderRowDef,
  MatRow,
  MatRowDef,
  MatTable,
  MatTableModule
} from '@angular/material/table';
import {MatPaginator} from '@angular/material/paginator';
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import {MatProgressSpinner} from '@angular/material/progress-spinner';

type Theme = 'slate' | 'warm' | 'dark';

function atLeastOneField(group: AbstractControl): ValidationErrors | null {
  const {firstName, lastName, email} = group.value;
  return [firstName, lastName, email].some(value => value?.trim()) ? null : {empty: true};
}

@Component({
  imports: [
    MatListModule,
    MatTable,
    MatHeaderRow,
    MatHeaderCell,
    MatRow,
    MatCell,
    MatColumnDef,
    MatRowDef,
    MatHeaderRowDef,
    MatCellDef,
    MatHeaderCellDef,
    MatPaginator,
    MatButtonModule,
    MatInputModule,
    MatTableModule,
    FormsModule,
    ReactiveFormsModule,
    MatProgressSpinner,
  ],
  selector: 'contact-list',
  styleUrl: './contact-list.css',
  templateUrl: './contact-list.html',
})
export class ContactListComponent {
  readonly theme = signal<Theme>('slate');
  private readonly nextTheme: Record<Theme, Theme> = {
    slate: 'warm',
    warm: 'dark',
    dark: 'slate',
  };
  private contactService = inject(ContactService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly formBuilder = inject(FormBuilder).nonNullable;
  protected readonly editingContact = signal<Contact | null>(null);
  protected readonly editForm = this.formBuilder.group({
    firstName: ['', Validators.maxLength(50)],
    lastName: ['', Validators.maxLength(80)],
    email: ['', Validators.email],
  }, {validators: atLeastOneField});
  displayedColumns: string[] = ['id', 'firstName', 'lastName', 'email', 'actions'];

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  isLoading = signal(false);
  loadFailed = signal(false);
  private lastRequest = {pageIndex: 0, pageSize: 5};
  isSaving = signal(false);
  contactPage = signal<ContactResponse | null>(null);

  ngOnInit(): void {
    this.loadPage(0, 5);
  }

  loadPage(pageIndex: number, pageSize: number): void {
    this.lastRequest = {pageIndex, pageSize};
    this.loadFailed.set(false);
    this.isLoading.set(true);
    this.contactService.getContacts(pageIndex, pageSize).pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (result: ContactResponse) => this.contactPage.set(result),
        error: (error: Error) => {
          console.error('Loading contacts failed: ', error);
          this.loadFailed.set(true);
        }
      });
  }

  retryLoad(): void {
    this.loadPage(this.lastRequest.pageIndex, this.lastRequest.pageSize);
  }

  startEdit(contact: Contact): void {
    this.editForm.reset(contact);
    this.editingContact.set(contact);
  }

  cancelEdit(): void {
    this.editingContact.set(null);
  }

  saveEdit(): void {
    if (this.isSaving()) return;

    const editing = this.editingContact();
    if (!editing) return;
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }
    const contact = {...editing, ...this.editForm.getRawValue()};

    this.isSaving.set(true);
    this.contactService
      .updateContact(contact, editing.version)
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: savedContact => {
          this.contactPage.update(page => {
            if (!page) return page;

            return {
              ...page,
              contacts: page.contacts.map(contact =>
                contact.id === savedContact.id ? savedContact : contact),
            };
          });

          if (this.editingContact() === editing) {
            this.cancelEdit();
          }
          this.snackBar.open('Contact saved locally', undefined, {duration: 3000});
        },
        error: (error: HttpErrorResponse) => {
          const message = error.status === 409
            ? 'This contact changed since you loaded it. Your edits are still here, but not saved.'
            : 'Could not save the contact. Your edits are still here, so you can try again.';
          this.snackBar.open(message, 'Dismiss');
        },
      });
  }

  importHubSpot(): void {
    this.isLoading.set(true);
    this.importContactsByCrm('HUBSPOT');
  }

  importSalesforce(): void {
    this.isLoading.set(true);
    this.importContactsByCrm('SALESFORCE');
  }

  cycleTheme(): void {
    this.theme.update(current => this.nextTheme[current]);
  }


  private importContactsByCrm(source: string): void {
    this.contactService.importContacts(source).pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (result: ContactResponse) => {
          this.loadFailed.set(false);
          this.contactPage.set(result);
        },
        error: (error: Error) => console.error('Import refresh failed: ', error)
      });
  }
}
