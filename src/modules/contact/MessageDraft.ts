/** Writes the visitor's first line and the links that send it. Nothing is stored. */
export class MessageDraft {
  constructor(
    private readonly template: string,
    private readonly whatsapp: string,
    private readonly mailto: string,
  ) {}

  text(about: string): string {
    return this.template.replace("{about}", about);
  }

  whatsappUrl(about: string): string {
    return `${this.whatsapp}?text=${encodeURIComponent(this.text(about))}`;
  }

  emailUrl(about: string): string {
    const subject = about.charAt(0).toUpperCase() + about.slice(1);
    return `${this.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(this.text(about))}`;
  }
}
