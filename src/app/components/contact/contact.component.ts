import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PROFILE } from '../../profile';
import { IconComponent } from '../../shared/icon.component';
import { RevealDirective, SpotlightDirective } from '../../shared/fx.directives';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [FormsModule, IconComponent, RevealDirective, SpotlightDirective],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss'
})
export class ContactComponent {
  contactForm = {
    name: '',
    email: '',
    subject: '',
    message: ''
  };

  formErrors = {
    name: '',
    email: '',
    subject: '',
    message: ''
  };

  isSubmitting = false;
  submitMessage = '';
  submitStatus: 'success' | 'error' | '' = '';

  private readonly web3formsEndpoint = 'https://api.web3forms.com/submit';
  // web3forms access keys are public by design
  private readonly web3formsAccessKey = '48acb9c7-06e4-4f81-a923-d9a3348b65fe';

  readonly p = PROFILE;
  copied = false;

  validateForm(): boolean {
    let isValid = true;
    this.formErrors = { name: '', email: '', subject: '', message: '' };

    if (!this.contactForm.name.trim()) {
      this.formErrors.name = 'Name is required';
      isValid = false;
    }

    if (!this.contactForm.email.trim()) {
      this.formErrors.email = 'Email is required';
      isValid = false;
    } else if (!this.isValidEmail(this.contactForm.email)) {
      this.formErrors.email = 'Please enter a valid email address';
      isValid = false;
    }

    if (!this.contactForm.subject.trim()) {
      this.formErrors.subject = 'Subject is required';
      isValid = false;
    }

    if (!this.contactForm.message.trim()) {
      this.formErrors.message = 'Message is required';
      isValid = false;
    }

    return isValid;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  async onSubmit(): Promise<void> {
    if (!this.validateForm()) {
      return;
    }

    this.isSubmitting = true;
    this.submitMessage = '';
    this.submitStatus = '';

    try {
      const payload = {
        access_key: this.web3formsAccessKey,
        name: this.contactForm.name,
        email: this.contactForm.email,
        subject: this.contactForm.subject,
        message: this.contactForm.message
      };

      const response = await fetch(this.web3formsEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const result: any = await response.json().catch(() => ({}));

      if (response.ok && result?.success) {
        this.submitMessage = "Thank you! Your message has been sent.";
        this.submitStatus = 'success';
        this.contactForm = { name: '', email: '', subject: '', message: '' };
      } else {
        const apiMessage = (result && (result.message || result.error)) || 'Unable to send message right now.';
        throw new Error(apiMessage);
      }
    } catch (error: any) {
      this.submitMessage = `Sorry, there was an error sending your message. ${error?.message || ''}`.trim();
      this.submitStatus = 'error';
    } finally {
      this.isSubmitting = false;
    }
  }

  async copyEmail() {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      this.copied = true;
      setTimeout(() => (this.copied = false), 2000);
    } catch {
      location.href = 'mailto:' + PROFILE.email; // clipboard blocked: fall back to the mail app
    }
  }
}
