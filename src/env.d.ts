declare namespace App {
  interface Locals {
    lang: import('./lib/text').Lang;
    /** Path without language, always in its German form, e.g. /geraete/muse-a3 */
    path: string;
    /** Language of the address the visitor opened; stays when the error page takes over */
    asked?: import('./lib/text').Lang;
  }
}
