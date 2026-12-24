export function downloadText(name: string, text: string, type: string): void {
  const link = document.createElement('a');
  // Adresu nie zwalniamy: zbyt wczesne revokeObjectURL mogłoby przerwać ratowanie danych.
  link.href = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  link.download = name;
  link.click();
}

/** Nietknięta treść, której aplikacja nie rozumie. */
export function downloadRaw(raw: string): void {
  downloadText('cases-surowe-dane.txt', raw, 'text/plain');
}
