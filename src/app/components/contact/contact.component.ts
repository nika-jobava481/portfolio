import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule],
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
  // Replace this with your real access key from web3forms.com
  private readonly web3formsAccessKey = '48acb9c7-06e4-4f81-a923-d9a3348b65fe';

  contactInfo = {
    email: 'jobavanika481@gmail.com',
    phone: '+995 555 47 67 35',
    location: 'Tbilisi, Georgia',
    linkedin: 'https://www.linkedin.com/in/nika-jobava/'
  };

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

  openLink(url: string) {
    if (url.startsWith('http')) {
      window.open(url, '_blank');
    } else if (url.startsWith('tel:')) {
      window.open(url);
    } else if (url.startsWith('mailto:')) {
      window.open(url);
    }
  }
}
